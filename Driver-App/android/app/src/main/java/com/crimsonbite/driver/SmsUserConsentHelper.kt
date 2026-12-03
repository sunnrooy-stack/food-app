package com.crimsonbite.driver

import android.app.Activity
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.Build
import com.google.android.gms.auth.api.phone.SmsRetriever
import com.google.android.gms.common.api.CommonStatusCodes
import com.google.android.gms.common.api.Status

/**
 * Implements Google SMS User Consent / SMS Retriever flow WITHOUT READ_SMS or RECEIVE_SMS permissions.
 */
class SmsUserConsentHelper(
    private val activity: Activity,
    private val onLaunchConsent: (Intent) -> Unit,
    private val onStatusError: (String) -> Unit
) {
    private var receiver: BroadcastReceiver? = null

    fun startListening() {
        unregister()
        SmsRetriever.getClient(activity).startSmsUserConsent(null)
            .addOnFailureListener { e ->
                onStatusError(e.message ?: "SMS User Consent unavailable on this device.")
            }

        val br = object : BroadcastReceiver() {
            override fun onReceive(context: Context?, intent: Intent?) {
                if (intent?.action != SmsRetriever.SMS_RETRIEVED_ACTION) return
                val extras = intent.extras ?: return
                val status = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    extras.getParcelable(SmsRetriever.EXTRA_STATUS, Status::class.java)
                } else {
                    @Suppress("DEPRECATION")
                    extras.get(SmsRetriever.EXTRA_STATUS) as? Status
                }
                if (status?.statusCode == CommonStatusCodes.SUCCESS) {
                    val consentIntent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                        extras.getParcelable(SmsRetriever.EXTRA_CONSENT_INTENT, Intent::class.java)
                    } else {
                        @Suppress("DEPRECATION")
                        extras.getParcelable(SmsRetriever.EXTRA_CONSENT_INTENT)
                    }
                    consentIntent?.let(onLaunchConsent)
                }
            }
        }
        receiver = br
        val filter = IntentFilter(SmsRetriever.SMS_RETRIEVED_ACTION)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            activity.registerReceiver(br, filter, Context.RECEIVER_EXPORTED)
        } else {
            activity.registerReceiver(br, filter)
        }
    }

    fun extractOtp(message: String?): String? {
        if (message.isNullOrBlank()) return null
        val match = Regex("\\b(\\d{4,6})\\b").find(message)
        return match?.groupValues?.getOrNull(1)
    }

    fun unregister() {
        receiver?.let {
            try {
                activity.unregisterReceiver(it)
            } catch (_: Exception) {
            }
        }
        receiver = null
    }
}

