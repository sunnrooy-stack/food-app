package com.crimsonbite.driver

import android.Manifest
import android.app.Activity
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import androidx.activity.result.ActivityResult
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import com.getcapacitor.JSObject
import com.getcapacitor.PermissionState
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback
import com.google.android.gms.auth.api.phone.SmsRetriever

@CapacitorPlugin(
    name = "DriverPermissions",
    permissions = [
        Permission(
            strings = [Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION],
            alias = "location"
        ),
        Permission(
            strings = [Manifest.permission.ACCESS_BACKGROUND_LOCATION],
            alias = "backgroundLocation"
        ),
        Permission(
            strings = [Manifest.permission.POST_NOTIFICATIONS],
            alias = "notifications"
        ),
        Permission(
            strings = [Manifest.permission.CAMERA],
            alias = "camera"
        )
    ]
)
class DriverPermissionsPlugin : Plugin() {

    private var gpsBroadcastReceiver: BroadcastReceiver? = null
    private var smsHelper: SmsUserConsentHelper? = null
    private var pendingSmsCall: PluginCall? = null

    override fun load() {
        super.load()
        registerLocationBroadcast()
    }

    override fun handleOnDestroy() {
        gpsBroadcastReceiver?.let {
            try {
                context.unregisterReceiver(it)
            } catch (_: Exception) {
            }
        }
        smsHelper?.unregister()
        super.handleOnDestroy()
    }

    private fun registerLocationBroadcast() {
        val br = object : BroadcastReceiver() {
            override fun onReceive(ctx: Context?, intent: Intent?) {
                if (intent?.action != LocationForegroundService.ACTION_LOCATION_BROADCAST) return
                val data = JSObject().apply {
                    put("lat", intent.getDoubleExtra("lat", 0.0))
                    put("lng", intent.getDoubleExtra("lng", 0.0))
                    put("accuracy", intent.getFloatExtra("accuracy", 0f))
                    put("speed", intent.getFloatExtra("speed", 0f))
                }
                notifyListeners("locationUpdate", data)
            }
        }
        gpsBroadcastReceiver = br
        val filter = IntentFilter(LocationForegroundService.ACTION_LOCATION_BROADCAST)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            context.registerReceiver(br, filter, Context.RECEIVER_NOT_EXPORTED)
        } else {
            context.registerReceiver(br, filter)
        }
    }

    private fun resolveSimpleStatus(permission: String, isGranted: Boolean): String {
        if (isGranted) return "ALLOWED"
        val act = activity ?: return "DENIED"
        val rationale = ActivityCompat.shouldShowRequestPermissionRationale(act, permission)
        return if (rationale) "DENIED" else "DENIED_OR_PROMPT"
    }

    @PluginMethod
    fun getPermissionStatus(call: PluginCall) {
        val fineGranted = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) ==
            PackageManager.PERMISSION_GRANTED
        val coarseGranted = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_COARSE_LOCATION) ==
            PackageManager.PERMISSION_GRANTED
        val locationStatus = when {
            fineGranted -> "ALLOWED"
            coarseGranted -> "COARSE_ONLY"
            else -> resolveSimpleStatus(Manifest.permission.ACCESS_FINE_LOCATION, false)
        }

        val bgStatus = if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            "NOT_REQUIRED"
        } else if (!fineGranted && !coarseGranted) {
            "NOT_REQUIRED"
        } else {
            val bgGranted = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_BACKGROUND_LOCATION) ==
                PackageManager.PERMISSION_GRANTED
            if (bgGranted) "ALLOWED" else "DENIED"
        }

        val notifStatus = if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
            "ALLOWED"
        } else {
            val granted = ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) ==
                PackageManager.PERMISSION_GRANTED
            if (granted) "ALLOWED" else "DENIED"
        }

        val cameraGranted = ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) ==
            PackageManager.PERMISSION_GRANTED
        val cameraStatus = if (cameraGranted) "ALLOWED" else "DENIED"

        val pm = context.getSystemService(Context.POWER_SERVICE) as PowerManager
        val batteryUnrestricted = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            pm.isIgnoringBatteryOptimizations(context.packageName)
        } else {
            true
        }

        val res = JSObject().apply {
            put("platform", "ANDROID")
            put("sdkInt", Build.VERSION.SDK_INT)
            put("manufacturer", Build.MANUFACTURER ?: "Android")
            put("location", locationStatus)
            put("backgroundLocation", bgStatus)
            put("notifications", notifStatus)
            put("camera", cameraStatus)
            put("backgroundTracking", if (LocationForegroundService.isRunning) "ACTIVE" else "INACTIVE")
            put("batteryRestrictions", if (batteryUnrestricted) "UNRESTRICTED" else "RESTRICTED")
        }
        call.resolve(res)
    }

    @PluginMethod
    fun requestLocationPermission(call: PluginCall) {
        if (getPermissionState("location") == PermissionState.GRANTED) {
            getPermissionStatus(call)
            return
        }
        requestPermissionForAlias("location", call, "onLocationPermissionResult")
    }

    @PermissionCallback
    private fun onLocationPermissionResult(call: PluginCall) {
        getPermissionStatus(call)
    }

    @PluginMethod
    fun requestBackgroundLocationPermission(call: PluginCall) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            getPermissionStatus(call)
            return
        }
        val fineGranted = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) ==
            PackageManager.PERMISSION_GRANTED
        if (!fineGranted) {
            call.reject("Grant foreground Location permission first before enabling Always Allow background tracking.")
            return
        }
        if (getPermissionState("backgroundLocation") == PermissionState.GRANTED) {
            getPermissionStatus(call)
            return
        }
        requestPermissionForAlias("backgroundLocation", call, "onBackgroundLocationResult")
    }

    @PermissionCallback
    private fun onBackgroundLocationResult(call: PluginCall) {
        getPermissionStatus(call)
    }

    @PluginMethod
    fun requestNotificationPermission(call: PluginCall) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
            getPermissionStatus(call)
            return
        }
        if (getPermissionState("notifications") == PermissionState.GRANTED) {
            getPermissionStatus(call)
            return
        }
        requestPermissionForAlias("notifications", call, "onNotificationResult")
    }

    @PermissionCallback
    private fun onNotificationResult(call: PluginCall) {
        getPermissionStatus(call)
    }

    @PluginMethod
    fun requestCameraPermission(call: PluginCall) {
        if (getPermissionState("camera") == PermissionState.GRANTED) {
            getPermissionStatus(call)
            return
        }
        requestPermissionForAlias("camera", call, "onCameraResult")
    }

    @PermissionCallback
    private fun onCameraResult(call: PluginCall) {
        getPermissionStatus(call)
    }

    @PluginMethod
    fun startLocationService(call: PluginCall) {
        val fineGranted = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) ==
            PackageManager.PERMISSION_GRANTED
        val coarseGranted = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_COARSE_LOCATION) ==
            PackageManager.PERMISSION_GRANTED
        if (!fineGranted && !coarseGranted) {
            call.reject("Location permission is required to start Foreground Location Service.")
            return
        }
        val intent = Intent(context, LocationForegroundService::class.java).apply {
            action = LocationForegroundService.ACTION_START
            putExtra("driverId", call.getInt("driverId", 0))
            putExtra("orderId", call.getInt("orderId", 0))
            putExtra("authToken", call.getString("authToken", ""))
            putExtra("apiBaseUrl", call.getString("apiBaseUrl", ""))
        }
        ContextCompat.startForegroundService(context, intent)
        call.resolve(JSObject().put("active", true))
    }

    @PluginMethod
    fun stopLocationService(call: PluginCall) {
        val intent = Intent(context, LocationForegroundService::class.java).apply {
            action = LocationForegroundService.ACTION_STOP
        }
        context.startService(intent)
        call.resolve(JSObject().put("active", false))
    }

    @PluginMethod
    fun dialPhone(call: PluginCall) {
        val raw = call.getString("phone", "")?.trim().orEmpty()
        val clean = raw.replace(Regex("[^0-9+]"), "")
        if (clean.isEmpty()) {
            call.reject("Phone number is unavailable.")
            return
        }
        val dialIntent = Intent(Intent.ACTION_DIAL).apply {
            data = Uri.parse("tel:$clean")
            flags = Intent.FLAG_ACTIVITY_NEW_TASK
        }
        context.startActivity(dialIntent)
        call.resolve(JSObject().put("dialed", true))
    }

    @PluginMethod
    fun startSmsConsent(call: PluginCall) {
        val act = activity
        if (act == null) {
            call.reject("Activity unavailable.")
            return
        }
        pendingSmsCall = call
        smsHelper = SmsUserConsentHelper(
            activity = act,
            onLaunchConsent = { consentIntent ->
                startActivityForResult(call, consentIntent, "onSmsConsentResult")
            },
            onStatusError = { errMsg ->
                pendingSmsCall?.reject(errMsg)
                pendingSmsCall = null
            }
        )
        smsHelper?.startListening()
    }

    @ActivityCallback
    private fun onSmsConsentResult(call: PluginCall?, result: ActivityResult) {
        if (call == null) return
        if (result.resultCode == Activity.RESULT_OK && result.data != null) {
            val message = result.data?.getStringExtra(SmsRetriever.EXTRA_SMS_MESSAGE)
            val otp = smsHelper?.extractOtp(message)
            smsHelper?.unregister()
            if (!otp.isNullOrBlank()) {
                call.resolve(JSObject().put("otp", otp))
                return
            }
        }
        smsHelper?.unregister()
        call.reject("SMS verification consent declined or OTP not detected.")
    }

    @PluginMethod
    fun enqueueBackgroundSync(call: PluginCall) {
        val reason = call.getString("reason", "SYNC") ?: "SYNC"
        BackgroundSyncWorker.enqueue(context, reason)
        call.resolve(JSObject().put("queued", true))
    }

    @PluginMethod
    fun openAppSettings(call: PluginCall) {
        val intent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
            data = Uri.fromParts("package", context.packageName, null)
            flags = Intent.FLAG_ACTIVITY_NEW_TASK
        }
        context.startActivity(intent)
        call.resolve()
    }

    @PluginMethod
    fun openBatteryOptimizationSettings(call: PluginCall) {
        val intent = Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK
        }
        context.startActivity(intent)
        call.resolve()
    }
}

