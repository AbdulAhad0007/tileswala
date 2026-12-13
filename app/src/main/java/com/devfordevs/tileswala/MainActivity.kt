package com.devfordevs.tileswala

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.getValue
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.devfordevs.tileswala.ui.navigation.TilesWalaNavHost
import com.devfordevs.tileswala.ui.theme.TilesWalaTheme
import com.devfordevs.tileswala.ui.viewmodel.AppViewModel

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            val appViewModel: AppViewModel = viewModel()
            val prefs by appViewModel.userPrefs.collectAsStateWithLifecycle()

            TilesWalaTheme(themeMode = prefs.themeMode) {
                TilesWalaNavHost(appViewModel = appViewModel)
            }
        }
    }
}
