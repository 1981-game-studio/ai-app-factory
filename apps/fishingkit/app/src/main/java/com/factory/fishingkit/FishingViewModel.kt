package com.factory.fishingkit

import android.app.Application
import android.content.Context
import androidx.lifecycle.AndroidViewModel
import androidx.compose.runtime.mutableStateListOf
import org.json.JSONArray

internal class RecordRepository(context: Context) {
    private val prefs = context.getSharedPreferences("fishingkit", Context.MODE_PRIVATE)
    fun load(key: String): List<String> {
        val array = JSONArray(prefs.getString(key, "[]") ?: "[]")
        return List(array.length()) { array.getString(it) }
    }
    fun save(key: String, values: List<String>) {
        prefs.edit().putString(key, JSONArray(values).toString()).apply()
    }
}

class FishingViewModel(application: Application) : AndroidViewModel(application) {
    private val repository = RecordRepository(application)
    internal val records = mutableStateListOf<String>().apply { addAll(repository.load("records")) }
    internal val gear = mutableStateListOf<String>().apply { addAll(repository.load("gear")) }
    internal fun saveRecords() = repository.save("records", records.toList())
    internal fun saveGear() = repository.save("gear", gear.toList())
}
