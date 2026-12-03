package com.tubemart.customer.network

import retrofit2.http.*

interface CustomerApiService {
    @POST("auth/send-otp")
    suspend fun sendOtp(@Body body: Map<String, String>): Map<String, Any>

    @POST("auth/verify-otp")
    suspend fun verifyOtp(@Body body: Map<String, String>): Map<String, Any>

    @GET("auth/me")
    suspend fun getMe(): Map<String, Any>

    @GET("restaurants")
    suspend fun listRestaurants(): Map<String, Any>

    @GET("customer/addresses")
    suspend fun listAddresses(): Map<String, Any>

    @POST("customer/addresses")
    suspend fun createAddress(@Body body: Map<String, Any?>): Map<String, Any>

    @PUT("customer/addresses/{id}")
    suspend fun updateAddress(@Path("id") id: Int, @Body body: Map<String, Any?>): Map<String, Any>

    @DELETE("customer/addresses/{id}")
    suspend fun deleteAddress(@Path("id") id: Int): Map<String, Any>

    @PATCH("customer/addresses/{id}/default")
    suspend fun setDefaultAddress(@Path("id") id: Int): Map<String, Any>

    @POST("customer/orders")
    suspend fun placeOrder(@Body body: Map<String, Any?>): Map<String, Any>

    @GET("customer/orders")
    suspend fun listOrders(): Map<String, Any>
}
