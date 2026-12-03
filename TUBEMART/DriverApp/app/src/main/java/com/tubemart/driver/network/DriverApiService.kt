package com.tubemart.driver.network

import retrofit2.http.*

interface DriverApiService {
    @POST("driver/auth/send-otp")
    suspend fun sendOtp(@Body body: Map<String, String>): Map<String, Any>

    @POST("driver/auth/verify-otp")
    suspend fun verifyOtp(@Body body: Map<String, Any?>): Map<String, Any>

    @GET("driver/account/check")
    suspend fun checkAccount(): Map<String, Any>

    @GET("driver/profile")
    suspend fun getProfile(): Map<String, Any>

    @GET("driver/kyc/status")
    suspend fun getKycStatus(): Map<String, Any>

    @POST("driver/kyc/submit")
    suspend fun submitKyc(@Body body: Map<String, Any?>): Map<String, Any>

    @PATCH("driver/kyc/resubmit")
    suspend fun resubmitKyc(@Body body: Map<String, Any?>): Map<String, Any>

    @PATCH("driver/availability")
    suspend fun toggleOnline(@Body body: Map<String, Boolean>): Map<String, Any>

    @GET("driver/orders/available")
    suspend fun getAvailableOrders(): Map<String, Any>

    @POST("driver/orders/{id}/accept")
    suspend fun acceptOrder(@Path("id") id: Int): Map<String, Any>

    @GET("driver/earnings")
    suspend fun getEarnings(): Map<String, Any>
}
