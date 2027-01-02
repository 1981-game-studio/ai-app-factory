package com.factory.fishingkit

import androidx.room.*
import kotlinx.coroutines.flow.Flow

@Entity(tableName = "fishing_entries", primaryKeys = ["category", "position"])
data class FishingEntry(val category: String, val position: Int, val value: String)

@Dao
abstract class FishingEntryDao {
    @Query("SELECT * FROM fishing_entries WHERE category = :category ORDER BY position")
    abstract fun observe(category: String): Flow<List<FishingEntry>>
    @Query("SELECT * FROM fishing_entries WHERE category = :category ORDER BY position")
    abstract suspend fun load(category: String): List<FishingEntry>
    @Query("DELETE FROM fishing_entries WHERE category = :category")
    abstract suspend fun clear(category: String)
    @Insert
    abstract suspend fun insert(entries: List<FishingEntry>)
    @Transaction
    open suspend fun replace(category: String, values: List<String>) {
        clear(category)
        insert(values.mapIndexed { index, value -> FishingEntry(category, index, value) })
    }
}

@Database(entities = [FishingEntry::class], version = 1, exportSchema = false)
abstract class FishingDatabase : RoomDatabase() {
    abstract fun entries(): FishingEntryDao
}
