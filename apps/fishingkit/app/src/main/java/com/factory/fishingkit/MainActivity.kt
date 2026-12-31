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
import org.json.JSONArray

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val prefs = getSharedPreferences("fishingkit", MODE_PRIVATE)
        setContent {
            MaterialTheme(colorScheme = darkColorScheme(
                primary = Color(0xFF65D9D0), background = Color(0xFF091B2B),
                surface = Color(0xFF142D42), onSurface = Color(0xFFEAF5FF)
            )) {
                var tab by remember { mutableIntStateOf(0) }
                val tabs = listOf("홈", "물때", "도감", "일지", "장비")
                val symbols = listOf("⌂", "≈", "◈", "▤", "⚓")
                val records = remember { mutableStateListOf<String>().apply {
                    val a = JSONArray(prefs.getString("records", "[]") ?: "[]")
                    for (i in 0 until a.length()) add(a.getString(i))
                } }
                val gear = remember { mutableStateListOf<String>().apply {
                    val a = JSONArray(prefs.getString("gear", "[]") ?: "[]")
                    for (i in 0 until a.length()) add(a.getString(i))
                } }
                Scaffold(bottomBar = {
                    NavigationBar {
                        tabs.forEachIndexed { i, label ->
                            NavigationBarItem(selected = tab == i, onClick = { tab = i },
                                icon = { Text(symbols[i]) }, label = { Text(label) })
                        }
                    }
                }) { padding ->
                    Column(Modifier.fillMaxSize().padding(padding).padding(20.dp)) {
                        Text("FishingKit", style = MaterialTheme.typography.headlineLarge)
                        Spacer(Modifier.height(16.dp))
                        when (tab) {
                            0 -> LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                                item { Panel("낚시 준비", "오늘의 조과를 기록하고 장비를 확인하세요.") }
                                item { Panel("물때 · 날씨", "실시간 데이터 미연결") }
                                item { Panel("나의 조과", "${records.size}건 기록") }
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

@Composable
private fun Panel(title: String, body: String) {
    Card(Modifier.fillMaxWidth(), shape = RoundedCornerShape(20.dp)) {
        Column(Modifier.padding(20.dp)) {
            Text(title, style = MaterialTheme.typography.titleLarge)
            Spacer(Modifier.height(8.dp))
            Text(body, style = MaterialTheme.typography.bodyMedium)
        }
    }
}

@Composable
private fun Catalog(prefs: android.content.SharedPreferences) {
    var query by remember { mutableStateOf("") }
    var category by remember { mutableStateOf("전체") }
    var selected by remember { mutableStateOf<Fish?>(null) }
    var favorites by remember { mutableStateOf(prefs.getStringSet("favorites", emptySet())!!.toSet()) }
    OutlinedTextField(query, { query = it }, label = { Text("어종 검색") }, singleLine = true, modifier = Modifier.fillMaxWidth())
    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        listOf("전체", "바다", "민물", "즐겨찾기").forEach { label ->
            FilterChip(selected = category == label, onClick = { category = label }, label = { Text(label) })
        }
    }
    val filtered = fishCatalog.filter {
        (category == "전체" || category == it.habitat || (category == "즐겨찾기" && it.scientific in favorites)) &&
        (it.name.contains(query.trim(), true) || it.scientific.contains(query.trim(), true))
    }
    Text("${filtered.size}종", style = MaterialTheme.typography.labelLarge)
    LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        items(filtered, key = { it.scientific }) { fish ->
            Card(onClick = { selected = fish }, modifier = Modifier.fillMaxWidth()) {
                Row(Modifier.padding(16.dp)) {
                    Column(Modifier.weight(1f)) {
                        Text(fish.name, style = MaterialTheme.typography.titleLarge)
                        Text(fish.scientific, style = MaterialTheme.typography.bodySmall)
                        Text(fish.habitat)
                    }
                    TextButton(onClick = {
                        favorites = if (fish.scientific in favorites) favorites - fish.scientific else favorites + fish.scientific
                        prefs.edit().putStringSet("favorites", favorites).apply()
                    }) { Text(if (fish.scientific in favorites) "★" else "☆") }
                }
            }
        }
    }
    selected?.let { fish ->
        AlertDialog(onDismissRequest = { selected = null }, title = { Text(fish.name) },
            text = { Text("${fish.scientific}\n서식 환경: ${fish.habitat}\n${fish.description}") },
            confirmButton = { TextButton(onClick = { selected = null }) { Text("닫기") } })
    }
}

@Composable
private fun EntryList(title: String, hint: String, entries: MutableList<String>, persist: () -> Unit) {
    var input by remember { mutableStateOf("") }
    Text(title, style = MaterialTheme.typography.titleLarge)
    OutlinedTextField(input, { input = it.take(300) }, label = { Text(hint) }, modifier = Modifier.fillMaxWidth())
    Button(onClick = { entries.add(0, input.trim()); persist(); input = "" }, enabled = input.isNotBlank()) { Text("추가") }
    LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        items(entries.size) { i ->
            Card(Modifier.fillMaxWidth()) {
                Row(Modifier.padding(12.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text(entries[i], Modifier.weight(1f))
                    TextButton(onClick = { entries.removeAt(i); persist() }) { Text("삭제") }
                }
            }
        }
    }
}
