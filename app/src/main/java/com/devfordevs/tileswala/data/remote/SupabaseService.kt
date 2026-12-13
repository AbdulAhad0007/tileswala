package com.devfordevs.tileswala.data.remote

import com.devfordevs.tileswala.BuildConfig
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

@Serializable
data class SupabaseAuthResponse(
    @SerialName("access_token") val accessToken: String = "",
    @SerialName("refresh_token") val refreshToken: String = "",
    val user: SupabaseUser? = null
)

@Serializable
data class SupabaseUser(
    val id: String = "",
    val email: String = ""
)

/**
 * Minimal cloud save payload scoped by `game_id = "tileswala"` so it cleanly
 * coexists with other games (like puzzlewala) in the same Supabase project.
 */
@Serializable
data class CloudSavePayload(
    @SerialName("user_id") val userId: String,
    @SerialName("game_id") val gameId: String = BuildConfig.GAME_ID,
    @SerialName("player_name") val playerName: String,
    val coins: Int,
    @SerialName("total_stars") val totalStars: Int,
    @SerialName("levels_completed") val levelsCompleted: Int,
    @SerialName("current_streak") val currentStreak: Int,
    @SerialName("best_score") val bestScore: Int,
    @SerialName("selected_theme") val selectedTheme: String,
    @SerialName("updated_at") val updatedAt: Long
)

@Serializable
data class LeaderboardEntry(
    @SerialName("user_id") val userId: String = "",
    @SerialName("game_id") val gameId: String = BuildConfig.GAME_ID,
    @SerialName("player_name") val playerName: String = "Player",
    val score: Int = 0,
    val stars: Int = 0,
    @SerialName("updated_at") val updatedAt: Long = 0L
)

class SupabaseService {

    private val json = Json {
        ignoreUnknownKeys = true
        encodeDefaults = true
    }

    private val baseUrl: String get() = BuildConfig.SUPABASE_URL.trimEnd('/')
    private val anonKey: String get() = BuildConfig.SUPABASE_ANON_KEY
    private val gameId: String get() = BuildConfig.GAME_ID

    val isConfigured: Boolean
        get() = baseUrl.isNotBlank() && anonKey.isNotBlank()

    suspend fun signUp(email: String, password: String): Result<SupabaseAuthResponse> =
        withContext(Dispatchers.IO) {
            runCatching {
                require(isConfigured) { "Supabase is not configured" }
                val body = """{"email":${json.encodeToString(email)},"password":${json.encodeToString(password)}}"""
                val raw = request("POST", "$baseUrl/auth/v1/signup", body = body)
                json.decodeFromString<SupabaseAuthResponse>(raw)
            }
        }

    suspend fun signIn(email: String, password: String): Result<SupabaseAuthResponse> =
        withContext(Dispatchers.IO) {
            runCatching {
                require(isConfigured) { "Supabase is not configured" }
                val body = """{"email":${json.encodeToString(email)},"password":${json.encodeToString(password)}}"""
                val raw = request("POST", "$baseUrl/auth/v1/token?grant_type=password", body = body)
                json.decodeFromString<SupabaseAuthResponse>(raw)
            }
        }

    suspend fun sendPasswordReset(email: String): Result<Unit> =
        withContext(Dispatchers.IO) {
            runCatching {
                require(isConfigured) { "Supabase is not configured" }
                val body = """{"email":${json.encodeToString(email)}}"""
                request("POST", "$baseUrl/auth/v1/recover", body = body)
                Unit
            }
        }

    suspend fun fetchCloudSave(userId: String, accessToken: String): Result<CloudSavePayload?> =
        withContext(Dispatchers.IO) {
            runCatching {
                require(isConfigured) { "Supabase is not configured" }
                val uid = URLEncoder.encode(userId, "UTF-8")
                val gid = URLEncoder.encode(gameId, "UTF-8")
                val url = "$baseUrl/rest/v1/game_saves?user_id=eq.$uid&game_id=eq.$gid&select=*"
                val raw = request("GET", url, accessToken = accessToken)
                json.decodeFromString<List<CloudSavePayload>>(raw).firstOrNull()
            }
        }

    suspend fun upsertCloudSave(payload: CloudSavePayload, accessToken: String): Result<Unit> =
        withContext(Dispatchers.IO) {
            runCatching {
                require(isConfigured) { "Supabase is not configured" }
                val url = "$baseUrl/rest/v1/game_saves?on_conflict=user_id,game_id"
                request(
                    method = "POST",
                    urlString = url,
                    body = json.encodeToString(payload),
                    accessToken = accessToken,
                    prefer = "resolution=merge-duplicates,return=minimal"
                )
                Unit
            }
        }

    suspend fun fetchLeaderboard(limit: Int = 25): Result<List<LeaderboardEntry>> =
        withContext(Dispatchers.IO) {
            runCatching {
                require(isConfigured) { "Supabase is not configured" }
                val gid = URLEncoder.encode(gameId, "UTF-8")
                val url = "$baseUrl/rest/v1/leaderboard?game_id=eq.$gid&order=score.desc&limit=$limit"
                val raw = request("GET", url)
                json.decodeFromString<List<LeaderboardEntry>>(raw)
            }
        }

    suspend fun submitLeaderboardScore(entry: LeaderboardEntry, accessToken: String): Result<Unit> =
        withContext(Dispatchers.IO) {
            runCatching {
                require(isConfigured) { "Supabase is not configured" }
                val url = "$baseUrl/rest/v1/leaderboard?on_conflict=user_id,game_id"
                request(
                    method = "POST",
                    urlString = url,
                    body = json.encodeToString(entry),
                    accessToken = accessToken,
                    prefer = "resolution=merge-duplicates,return=minimal"
                )
                Unit
            }
        }

    private fun request(
        method: String,
        urlString: String,
        body: String? = null,
        accessToken: String? = null,
        prefer: String? = null
    ): String {
        val conn = (URL(urlString).openConnection() as HttpURLConnection).apply {
            requestMethod = method
            connectTimeout = 10_000
            readTimeout = 10_000
            setRequestProperty("apikey", anonKey)
            setRequestProperty("Authorization", "Bearer ${accessToken?.takeIf { it.isNotBlank() } ?: anonKey}")
            setRequestProperty("Content-Type", "application/json")
            if (!prefer.isNullOrBlank()) {
                setRequestProperty("Prefer", prefer)
            }
            if (body != null) {
                doOutput = true
            }
        }

        try {
            if (body != null) {
                conn.outputStream.use { it.write(body.toByteArray(Charsets.UTF_8)) }
            }
            val code = conn.responseCode
            val stream = if (code in 200..299) conn.inputStream else conn.errorStream
            val text = stream?.bufferedReader(Charsets.UTF_8)?.readText().orEmpty()
            if (code !in 200..299) {
                throw IllegalStateException("Supabase HTTP $code: $text")
            }
            return text
        } finally {
            conn.disconnect()
        }
    }
}
