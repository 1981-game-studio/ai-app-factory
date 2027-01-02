package com.factory.fishingkit

import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import okhttp3.OkHttpClient
import retrofit2.Retrofit
import java.util.concurrent.TimeUnit
import javax.inject.Inject
import javax.inject.Singleton

@Module
@InstallIn(SingletonComponent::class)
object NetworkModule {
    @Provides
    @Singleton
    fun provideHttpClient(): OkHttpClient = OkHttpClient.Builder()
        .connectTimeout(10, TimeUnit.SECONDS)
        .readTimeout(20, TimeUnit.SECONDS)
        .writeTimeout(20, TimeUnit.SECONDS)
        .followSslRedirects(false)
        .build()
}

@Singleton
class RetrofitFactory @Inject constructor(private val client: OkHttpClient) {
    fun create(baseUrl: String): Retrofit {
        require(baseUrl.startsWith("https://")) { "HTTPS required" }
        return Retrofit.Builder().baseUrl(baseUrl).client(client).build()
    }
}
