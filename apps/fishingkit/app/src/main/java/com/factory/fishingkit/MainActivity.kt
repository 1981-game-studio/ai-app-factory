package com.factory.fishingkit

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.saveable.rememberSaveable
import org.json.JSONArray

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val prefs = getSharedPreferences("fishingkit", MODE_PRIVATE)
        setContent {
            var themeMode by rememberSaveable { mutableStateOf(prefs.getString("theme", "system") ?: "system") }
            val dark = themeMode == "dark" || (themeMode == "system" && isSystemInDarkTheme())
            MaterialTheme(colorScheme = if (dark) darkColorScheme(
                primary = Color(0xFF65D9D0), background = Color(0xFF091B2B),
                surface = Color(0xFF142D42), onSurface = Color(0xFFEAF5FF)
            ) else lightColorScheme(primary = Color(0xFF006B68), background = Color(0xFFF3F8FA), surface = Color(0xFFFFFFFF), onSurface = Color(0xFF142D42))) {
                var tab by rememberSaveable { mutableIntStateOf(0) }
                val tabs = listOf("홈", "물때", "도감", "일지", "장비")
                var guide by remember { mutableStateOf(false) }
                val symbols = listOf("⌂", "≈", "◈", "▤", "⚓")
                val records = remember { mutableStateListOf<String>().apply {
                    val a = JSONArray(prefs.getString("records", "[]") ?: "[]")
                    for (i in 0 until a.length()) add(a.getString(i))
                } }
                val gear = remember { mutableStateListOf<String>().apply {
                    val a = JSONArray(prefs.getString("gear", "[]") ?: "[]")
                    for (i in 0 until a.length()) add(a.getString(i))
                } }
                if (guide) GuideDialog { guide = false }
                Scaffold(bottomBar = {
                    NavigationBar {
                        tabs.forEachIndexed { i, label ->
                            NavigationBarItem(selected = tab == i, onClick = { tab = i },
                                icon = { Text(symbols[i]) }, label = { Text(label) })
                        }
                    }
                }) { padding ->
                    Column(Modifier.fillMaxSize().padding(padding).padding(20.dp)) {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text("FishingKit", style = MaterialTheme.typography.headlineLarge)
                            TextButton(onClick = {
                                themeMode = when (themeMode) { "system" -> "dark"; "dark" -> "light"; else -> "system" }
                                prefs.edit().putString("theme", themeMode).apply()
                            }) { Text(when (themeMode) { "dark" -> "다크"; "light" -> "라이트"; else -> "시스템" }) }
                        }
                        Spacer(Modifier.height(16.dp))
                        when (tab) {
                            0 -> LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                                item {
                                    Card(colors = CardDefaults.cardColors(containerColor = Color(0xFF17465A), contentColor = Color(0xFFEAF5FF)), shape = RoundedCornerShape(24.dp)) {
                                        Column(Modifier.fillMaxWidth().padding(24.dp)) {
                                            Text("FISHING COMPANION", color = Color(0xFF65D9D0), style = MaterialTheme.typography.labelLarge)
                                            Spacer(Modifier.height(12.dp))
                                            Text("오늘도 즐거운 낚시", style = MaterialTheme.typography.headlineMedium)
                                            Text("기록하고, 배우고, 준비하세요.")
                                            Spacer(Modifier.height(16.dp))
                                            Button(onClick = { tab = 3 }) { Text("조과 기록하기") }
                                        }
                                    }
                                }
                                item { OutlinedButton(onClick = { guide = true }, modifier = Modifier.fillMaxWidth()) { Text("채비 · 매듭 가이드") } }
                                item { Panel("물때 · 날씨", "실시간 데이터 미연결") }
                                item { Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) { Box(Modifier.weight(1f)) { Panel("조과", "${records.size}건") }; Box(Modifier.weight(1f)) { Panel("장비", "${gear.size}개") } } }
                                items(tabs.drop(1)) { name -> OutlinedButton(onClick = { tab = tabs.indexOf(name) }, modifier = Modifier.fillMaxWidth()) { Text(name) } }
                            }
                            1 -> Panel("물때 정보", "실시간 조석 API 연동 전입니다. 출조 전 공식 조석 예보를 확인하세요.")
                            2 -> Catalog(prefs)
                            3 -> EntryList("조과 일지", "어종 · 장소 · 크기", records) {
                                prefs.edit().putString("records", JSONArray(records.toList()).toString()).apply()
                            }
                            4 -> EntryList("장비 관리", "장비 이름", gear) {
                                prefs.edit().putString("gear", JSONArray(gear.toList()).toString()).apply()
                            }
                        }
                    }
                }
            }
        }
    }
}
