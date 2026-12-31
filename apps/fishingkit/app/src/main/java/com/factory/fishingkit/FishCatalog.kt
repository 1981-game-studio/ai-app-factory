package com.factory.fishingkit

internal data class Fish(val name: String, val scientific: String, val habitat: String, val description: String)
internal val fishCatalog = listOf(
    Fish("감성돔", "Acanthopagrus schlegelii", "바다", "연안의 암초와 모래 바닥 주변에 서식한다."),
    Fish("참돔", "Pagrus major", "바다", "연안에서 대륙붕까지 분포하는 도미류."),
    Fish("농어", "Lateolabrax japonicus", "바다", "연안과 하구에 나타나는 포식성 어류."),
    Fish("고등어", "Scomber japonicus", "바다", "무리를 이루어 이동하는 회유성 어류."),
    Fish("붕어", "Carassius auratus", "민물", "흐름이 느린 하천과 호수에 서식한다."),
    Fish("잉어", "Cyprinus carpio", "민물", "호수와 하천의 바닥 가까이에서 먹이를 찾는다."),
    Fish("광어", "Paralichthys olivaceus", "바다", "모래 바닥에 몸을 숨기는 넙치류."),
    Fish("조피볼락", "Sebastes schlegelii", "바다", "연안 암초 주변에 서식한다."),
    Fish("전갱이", "Trachurus japonicus", "바다", "연안에서 무리를 이루는 회유성 어류."),
    Fish("갈치", "Trichiurus lepturus", "바다", "길고 납작한 몸을 가진 포식성 어류."),
    Fish("방어", "Seriola quinqueradiata", "바다", "활발하게 이동하는 대형 회유성 어류."),
    Fish("돌돔", "Oplegnathus fasciatus", "바다", "암초 주변에 서식하며 단단한 먹이를 먹는다."),
    Fish("쏘가리", "Siniperca scherzeri", "민물", "하천의 돌과 바위 주변에 서식하는 포식성 어류."),
    Fish("메기", "Silurus asotus", "민물", "수염이 발달한 저서성 어류."),
    Fish("가물치", "Channa argus", "민물", "수초가 많은 정수역에 서식하는 포식성 어류."),
    Fish("피라미", "Zacco platypus", "민물", "하천의 흐르는 물에서 흔히 관찰되는 어류.")
)
