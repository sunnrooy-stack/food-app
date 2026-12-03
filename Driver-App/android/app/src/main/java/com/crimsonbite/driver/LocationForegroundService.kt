package com.crimsonbite.driver

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import com.google.android.gms.location.FusedLocationProviderClient
import com.google.android.gms.location.LocationCallback
import com.google.android.gms.location.LocationRequest
import com.google.android.gms.location.LocationResult
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.Priority
import org.json.JSONObject
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

class LocationForegroundService : Service() {

    companion object {
        const val CHANNEL_ID = "crimsonbite_driver_location"
        const val NOTIFICATION_ID = 4102
        const val ACTION_START = "com.crimsonbite.driver.ACTION_START_LOCATION"
        const val ACTION_STOP = "com.crimsonbite.driver.ACTION_STOP_LOCATION"
        const val ACTION_LOCATION_BROADCAST = "com.crimsonbite.driver.LOCATION_UPDATE"

        @Volatile
        var isRunning: Boolean = false
            private set
    }

    private lateinit var fusedClient: FusedLocationProviderClient
    private var locationCallback: LocationCallback? = null
    private var wakeLock: PowerManager.WakeLock? = null
    private val ioExecutor = Executors.newSingleThreadExecutor()

    private var driverId: Int = 0
    private var orderId: Int = 0
    private var authToken: String = ""
    private var apiBaseUrl: String = ""

    override fun onCreate() {
        super.onCreate()
        fusedClient = LocationServices.getFusedLocationProviderClient(this)
        createNotificationChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP) {
            stopTrackingAndSelf()
            return START_NOT_STICKY
        }

        val hasFine = ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION) ==
            PackageManager.PERMISSION_GRANTED
        val hasCoarse = ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_COARSE_LOCATION) ==
            PackageManager.PERMISSION_GRANTED
        if (!hasFine && !hasCoarse) {
            stopSelf()
            return START_NOT_STICKY
        }

        driverId = intent?.getIntExtra("driverId", 0) ?: driverId
        orderId = intent?.getIntExtra("orderId", 0) ?: orderId
        authToken = intent?.getStringExtra("authToken") ?: authToken
        apiBaseUrl = intent?.getStringExtra("apiBaseUrl") ?: apiBaseUrl

        val notification = buildNotification(
            if (orderId > 0) "Active Delivery #$orderId • Live GPS Tracking"
            else "Online & Ready • Live Partner Location"
        )

        val fgsType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION
        } else {
            0
        }
        ServiceCompat.startForeground(this, NOTIFICATION_ID, notification, fgsType)
        isRunning = true

        acquirePartialWakeLock()
        startFusedUpdates()
        return START_STICKY
    }

    private fun acquirePartialWakeLock() {
        if (wakeLock?.isHeld == true) return
        val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
        wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "CrimsonBiteDriver::LocationWakeLock")
        wakeLock?.setReferenceCounted(false)
        wakeLock?.acquire(4 * 60 * 60 * 1000L) // Safe upper bound while service active
    }

    private fun startFusedUpdates() {
        locationCallback?.let { fusedClient.removeLocationUpdates(it) }

        val request = LocationRequest.Builder(Priority.PRIORITY_HIGH_ACCURACY, 5000L)
            .setMinUpdateIntervalMillis(3000L)
            .setMinUpdateDistanceMeters(5f)
            .build()

        val callback = object : LocationCallback() {
            override fun onLocationResult(result: LocationResult) {
                val loc = result.lastLocation ?: return
                val broadcast = Intent(ACTION_LOCATION_BROADCAST).apply {
                    setPackage(packageName)
                    putExtra("lat", loc.latitude)
                    putExtra("lng", loc.longitude)
                    putExtra("accuracy", loc.accuracy)
                    putExtra("speed", loc.speed)
                }
                sendBroadcast(broadcast)
                pushToBackend(loc.latitude, loc.longitude, loc.accuracy, loc.speed)
            }
        }
        locationCallback = callback
        try {
            fusedClient.requestLocationUpdates(request, callback, Looper.getMainLooper())
        } catch (_: SecurityException) {
            stopTrackingAndSelf()
        }
    }

    private fun pushToBackend(lat: Double, lng: Double, accuracy: Float, speed: Float) {
        if (apiBaseUrl.isBlank() || authToken.isBlank()) return
        ioExecutor.execute {
            try {
                val url = URL("${apiBaseUrl.trimEnd('/')}/driver/location")
                val conn = (url.openConnection() as HttpURLConnection).apply {
                    requestMethod = "POST"
                    connectTimeout = 8000
                    readTimeout = 8000
                    doOutput = true
                    setRequestProperty("Content-Type", "application/json")
                    setRequestProperty("Authorization", "Bearer $authToken")
                }
                val payload = JSONObject().apply {
                    put("lat", lat)
                    put("lng", lng)
                    put("accuracy", accuracy.toDouble())
                    put("speed", speed.toDouble())
                    if (orderId > 0) put("orderId", orderId)
                }
                OutputStreamWriter(conn.outputStream).use { it.write(payload.toString()) }
                conn.responseCode
                conn.disconnect()
            } catch (_: Exception) {
                // Network may be temporarily down; WorkManager / next GPS ping handles recovery
            }
        }
    }

    private fun stopTrackingAndSelf() {
        isRunning = false
        locationCallback?.let { fusedClient.removeLocationUpdates(it) }
        locationCallback = null
        if (wakeLock?.isHeld == true) {
            wakeLock?.release()
        }
        wakeLock = null
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    override fun onDestroy() {
        isRunning = false
        locationCallback?.let { fusedClient.removeLocationUpdates(it) }
        if (wakeLock?.isHeld == true) wakeLock?.release()
        ioExecutor.shutdownNow()
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Delivery Partner Location Tracking",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Disclosed foreground tracking while Online or delivering an active order."
            }
            val nm = getSystemService(NotificationManager::class.java)
            nm?.createNotificationChannel(channel)
        }
    }

    private fun buildNotification(subtitle: String): Notification {
        val launchIntent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val piFlags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        val pendingIntent = PendingIntent.getActivity(this, 0, launchIntent, piFlags)

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("CrimsonBite Partner Online")
            .setContentText(subtitle)
            .setSmallIcon(android.R.drawable.ic_menu_mylocation)
            .setOngoing(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setContentIntent(pendingIntent)
            .build()
    }
}

