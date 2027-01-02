package com.factory.fishingkit

import android.app.Application
import android.content.Context
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import androidx.compose.runtime.mutableStateListOf
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import androidx.room.Room
import androidx.room.withTransaction
import kotlinx.coroutines.launch
import kotlinx.coroutines.channels.Channel
import org.json.JSONArray

@javax.inject.Singleton
class RecordRepository @javax.inject.Inject constructor(@dagger.hilt.android.qualifiers.ApplicationContext context: Context) {
    private val prefs = context.getSharedPreferences("fishingkit", Context.MODE_PRIVATE)
    private val db = Room.databaseBuilder(context.applicationContext, FishingDatabase::class.java, "fishingkit.db").build()
    private val dao = db.entries()
    suspend fun migrate() {
        if (prefs.getBoolean("room_migrated", false)) return
        db.withTransaction {
            for (key in listOf("records", "gear")) {
                val array = JSONArray(prefs.getString(key, "[]") ?: "[]")
                if (dao.load(key).isEmpty()) dao.replace(key, List(array.length()) { array.getString(it) })
            }
        }
        check(prefs.edit().putBoolean("room_migrated", true).commit())
    }
    suspend fun load(key: String) = dao.load(key).map { it.value }
    suspend fun save(key: String, values: List<String>) = dao.replace(key, values)
    fun close() = db.close()
}

@dagger.hilt.android.lifecycle.HiltViewModel
class FishingViewModel @javax.inject.Inject constructor(application: Application, private val repository: RecordRepository) : AndroidViewModel(application) {
    internal val records = mutableStateListOf<String>()
    internal val gear = mutableStateListOf<String>()
    private val _ready = MutableStateFlow(false)
    internal val ready = _ready.asStateFlow()
    private val _error = MutableStateFlow<String?>(null)
    internal val error = _error.asStateFlow()
    private val writes = Channel<Pair<String, List<String>>>(Channel.UNLIMITED)
    init {
        viewModelScope.launch {
            try {
                repository.migrate()
                records.addAll(repository.load("records"))
                gear.addAll(repository.load("gear"))
                _ready.value = true
                for ((key, values) in writes) repository.save(key, values)
            } catch (e: kotlinx.coroutines.CancellationException) {
                throw e
            } catch (e: Exception) {
                _ready.value = false
                _error.value = "저장소 오류: 앱을 다시 실행해 주세요."
            }
        }
    }
    internal fun saveRecords() { writes.trySend("records" to records.toList()) }
    internal fun saveGear() { writes.trySend("gear" to gear.toList()) }
    override fun onCleared() { writes.close(); super.onCleared() }
}
