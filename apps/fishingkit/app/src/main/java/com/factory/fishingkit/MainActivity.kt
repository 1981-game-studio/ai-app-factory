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
                        Text("FishingKit", style = MaterialTheme.typography.headlineLarge)
                        Spacer(Modifier.height(16.dp))
                        when (tab) {
                            0 -> LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                                item {
                                    Card(colors = CardDefaults.cardColors(containerColor = Color(0xFF17465A)), shape = RoundedCornerShape(24.dp)) {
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
    var editing by remember { mutableStateOf<Int?>(null) }
    var deleting by remember { mutableStateOf<Int?>(null) }
    Text(title, style = MaterialTheme.typography.titleLarge)
    Text("총 ${entries.size}건", style = MaterialTheme.typography.labelLarge)
    OutlinedTextField(input, { input = it.take(300) }, label = { Text(hint) }, modifier = Modifier.fillMaxWidth())
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Button(onClick = {
            val index = editing
            if (index == null) entries.add(0, input.trim()) else entries[index] = input.trim()
            persist()
            input = ""
            editing = null
        }, enabled = input.isNotBlank()) { Text(if (editing == null) "추가" else "수정 저장") }
        if (editing != null) TextButton(onClick = { editing = null; input = "" }) { Text("취소") }
    }
    if (entries.isEmpty()) Panel("아직 기록이 없어요", "첫 기록을 추가해 보세요.")
    LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        items(entries.size) { i ->
            Card(Modifier.fillMaxWidth()) {
                Column(Modifier.padding(16.dp)) {
                    Text(entries[i], style = MaterialTheme.typography.bodyLarge)
                    Row {
                        TextButton(onClick = { editing = i; input = entries[i] }) { Text("수정") }
                        TextButton(onClick = { deleting = i }) { Text("삭제") }
                    }
                }
            }
        }
    }
    deleting?.let { index ->
        AlertDialog(onDismissRequest = { deleting = null },
            title = { Text("기록 삭제") }, text = { Text("이 기록을 삭제하시겠습니까?") },
            confirmButton = { TextButton(onClick = {
                entries.removeAt(index)
                persist()
                editing = null
                input = ""
                deleting = null
            }) { Text("삭제") } },
            dismissButton = { TextButton(onClick = { deleting = null }) { Text("취소") } })
    }
}

@Composable
private fun GuideDialog(close: () -> Unit) {
    val guides = listOf(
        "루어 채비" to "대상 어종과 수심에 맞는 루어와 라인을 선택합니다.",
        "찌낚시 채비" to "찌의 부력과 봉돌의 무게를 맞추고 수심을 조절합니다.",
        "원투 채비" to "낚싯대의 허용 봉돌 무게를 확인하고 주변 사람과 충분한 거리를 확보합니다.",
        "팔로마 매듭" to "겹친 줄을 고리에 통과시키고 느슨한 매듭을 만든 뒤 고리 전체를 줄의 고리 안으로 통과시킵니다. 적셔서 조입니다.",
        "유니 매듭" to "줄을 고리에 통과시킨 후 고리를 만들고 끝줄을 겹친 줄 주변에 여러 번 감아 적신 뒤 조입니다."
    )
    AlertDialog(onDismissRequest = close, title = { Text("채비 · 매듭 가이드") },
        text = {
            LazyColumn(Modifier.heightIn(max = 420.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                items(guides) { (name, detail) ->
                    Text(name, style = MaterialTheme.typography.titleMedium)
                    Text(detail, style = MaterialTheme.typography.bodyMedium)
                }
                item { Text("사용 전 매듭 강도와 장비 상태를 확인하세요.") }
            }
        }, confirmButton = { TextButton(onClick = close) { Text("닫기") } })
}
