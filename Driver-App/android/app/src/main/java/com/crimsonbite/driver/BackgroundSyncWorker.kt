package com.crimsonbite.driver

import android.content.Context
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import androidx.work.workDataOf

class BackgroundSyncWorker(
    appContext: Context,
    params: WorkerParameters
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        val taskReason = inputData.getString("reason") ?: "SYNC"
        // Legitimate background synchronization hook (e.g., pending telemetry/upload queue when network reconnects)
        return if (taskReason.isNotBlank()) Result.success() else Result.retry()
    }

    companion object {
        private const val UNIQUE_WORK_NAME = "crimsonbite_driver_bg_sync"

        fun enqueue(context: Context, reason: String) {
            val constraints = Constraints.Builder()
                .setRequiredNetworkType(NetworkType.CONNECTED)
                .build()

            val request = OneTimeWorkRequestBuilder<BackgroundSyncWorker>()
                .setConstraints(constraints)
                .setInputData(workDataOf("reason" to reason))
                .build()

            WorkManager.getInstance(context).enqueueUniqueWork(
                UNIQUE_WORK_NAME,
                ExistingWorkPolicy.REPLACE,
                request
            )
        }
    }
}

