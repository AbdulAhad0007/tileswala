package com.devfordevs.tileswala

import android.app.Application
import androidx.room.Room
import com.devfordevs.tileswala.data.TilesWalaRepository
import com.devfordevs.tileswala.data.local.PreferencesRepository
import com.devfordevs.tileswala.data.local.TilesWalaDatabase
import com.devfordevs.tileswala.data.remote.SupabaseService
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

class TilesWalaApp : Application() {

    private val appScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    val database: TilesWalaDatabase by lazy {
        Room.databaseBuilder(
            applicationContext,
            TilesWalaDatabase::class.java,
            "tileswala.db"
        ).fallbackToDestructiveMigration().build()
    }

    val repository: TilesWalaRepository by lazy {
        TilesWalaRepository(
            db = database,
            prefs = PreferencesRepository(applicationContext),
            supabase = SupabaseService()
        )
    }

    override fun onCreate() {
        super.onCreate()
        appScope.launch {
            repository.initialize()
        }
    }
}
