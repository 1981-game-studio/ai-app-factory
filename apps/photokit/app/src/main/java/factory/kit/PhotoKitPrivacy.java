package factory.kit;

/** In-app data handling notice. The public policy uses the same release text. */
final class PhotoKitPrivacy {
    private PhotoKitPrivacy() {}
    static String notice(String locale,boolean live,boolean test){
        String[] p;
        switch(locale){
            case "ko":
                p = new String[]{
                    "PhotoKit은 계정 없이 사진을 압축하거나 크기·형식을 변환할 수 있습니다. 사용자가 시스템 파일 선택기로 선택한 사진과 변환 결과는 기기에서 처리되며 PhotoKit은 사진 내용, EXIF/GPS 메타데이터 또는 변환 결과를 자체 서버나 광고 SDK에 전송하지 않습니다. 원본 파일은 수정하지 않으며, 변환 시 원본 EXIF/GPS 정보를 복사하지 않습니다. 선택한 파일이 클라우드 저장 제공자에 있는 경우 해당 제공자의 다운로드 및 저장 동작은 제공자의 정책을 따릅니다.",
                    "선택 목록은 앱 실행 중 메모리에 보관합니다. 임시 출력은 앱 전용 캐시에 저장되며 저장 완료, 취소 또는 오류 시 삭제를 시도합니다. 앱이 비정상 종료된 경우 캐시 파일이 남을 수 있습니다. Android 설정에서 PhotoKit의 캐시 또는 저장공간을 삭제하거나 앱을 제거할 수 있습니다. 사용자가 지정한 위치에 저장한 이미지 또는 ZIP 파일은 별도로 관리하고 삭제해야 합니다.",
                    "광고가 포함된 출시 버전은 Google AdMob의 하단 배너와 User Messaging Platform(UMP)을 사용합니다. Google 광고 SDK는 광고 제공·측정·분석 및 부정행위 방지 등을 위해 IP 주소(대략적인 위치 추정 가능), 앱과 광고 상호작용, 오류 로그와 진단 정보, 기기 또는 계정 관련 식별자를 수집·공유할 수 있습니다. 출시 버전은 Android 광고 ID 권한을 선언하며, 기기 설정과 동의 상태에 따라 광고 SDK가 광고 ID 및 기타 식별자를 사용할 수 있습니다. 별도의 앱 분석 SDK는 사용하지 않습니다. Google 광고 SDK 데이터는 전송 중 TLS로 암호화됩니다.",
                    "UMP는 적용 지역의 개인정보 선택 요구와 동의 상태를 Google과 통신하여 확인하고 필요한 동의 양식을 표시합니다. 광고 요청이 허용되지 않거나 동의 확인에 오류가 발생하면 광고를 요청하지 않습니다. 필요한 경우 표시되는 개인정보 옵션 버튼에서 선택을 변경할 수 있습니다. 광고는 동의 선택 및 Google 설정에 따라 달라질 수 있습니다.",
                    "Google이 제공받은 데이터의 처리, 보관, 삭제 및 권리는 Google 개인정보처리방침(https://policies.google.com/privacy?hl=ko) 및 광고 기술(https://policies.google.com/technologies/ads?hl=ko)을 참고하세요. 앱 데이터 삭제나 앱 제거만으로 Google이 이미 보유한 데이터가 삭제되는 것은 아닙니다.",
                    "운영자: 1981 Game Studio. 개인정보 문의는 sdchoi1981@gmail.com으로 보내 주세요. 문의 이메일 및 내용은 답변과 문제 확인에 필요한 범위에서 사용하고, 문의 처리에 필요한 기간 또는 법령상 요구되는 기간 동안 보관합니다. 문의 기록의 열람, 정정 또는 삭제를 요청할 수 있습니다.",
                    "일반 개발용 debug 빌드는 광고 SDK 또는 네트워크 권한을 포함하지 않습니다.",
                    "테스트 빌드 전용: Google Mobile Ads 및 UMP는 샘플 광고와 동의를 위해 Google과 통신할 수 있습니다. 실제 광고나 수익은 없습니다."
                }; break;
            case "ja":
                p = new String[]{
                    "PhotoKitではアカウントを作成せずに写真の圧縮、サイズ変更、形式変換ができます。システムのファイル選択画面で選んだ写真と変換結果は端末内で処理します。PhotoKitは写真の内容、EXIF/GPSメタデータ、変換結果を独自サーバーや広告SDKに送信しません。元のファイルは変更せず、再エンコード時に元のEXIF/GPS情報をコピーしません。クラウドストレージのファイルを選択した場合、その提供者によるダウンロードや保存は提供者のポリシーに従います。",
                    "選択リストはアプリの実行中にメモリに保持します。一時ファイルはアプリ専用キャッシュに保存し、保存完了、キャンセル、エラー時に削除を試みます。アプリが異常終了した場合はキャッシュが残ることがあります。Android設定でPhotoKitのキャッシュまたはストレージを消去するか、アプリをアンインストールできます。指定場所に保存した画像やZIPファイルは別途管理・削除してください。",
                    "広告付きのリリース版はGoogle AdMobの下部バナーとUser Messaging Platform（UMP）を使用します。Googleの広告SDKは、広告配信、測定、分析、不正防止などのため、IPアドレス（おおよその位置の推定に使用される場合があります）、アプリや広告との操作情報、クラッシュログと診断情報、端末やアカウント関連の識別子を収集・共有する場合があります。リリース版はAndroid広告IDの権限を宣言し、端末の設定と同意状況に応じて広告SDKが広告IDや他の識別子を使用する場合があります。独立した分析SDKは使用しません。広告SDKのデータは送信中にTLSで暗号化されます。",
                    "UMPは地域別のプライバシー要件と同意の状態をGoogleと通信して確認し、必要な同意フォームを表示します。広告リクエストが許可されない場合や同意確認に失敗した場合、広告をリクエストしません。必要な場合に表示されるプライバシー設定ボタンで選択を変更できます。広告は同意の選択とGoogleの設定によって異なります。",
                    "Googleに提供されたデータの処理、保存、削除および権利については、Googleプライバシーポリシー（https://policies.google.com/privacy?hl=ja）と広告技術（https://policies.google.com/technologies/ads?hl=ja）をご確認ください。アプリのデータ削除やアンインストールだけでは、Googleが既に保持しているデータは削除されません。",
                    "運営者：1981 Game Studio。プライバシーに関するお問い合わせはsdchoi1981@gmail.comまでお送りください。メールアドレスと内容は回答や問題確認に必要な範囲で使用し、対応に必要な期間または法令で定められた期間保管します。問い合わせ記録の開示、訂正または削除を求めることができます。",
                    "通常の開発用debugビルドには広告SDKや通信権限が含まれません。",
                    "テスト版のみ：Google Mobile AdsとUMPはサンプル広告や同意のためGoogleと通信する場合があります。本番広告や収益はありません。"
                }; break;
            default:
                p = new String[]{
                    "PhotoKit compresses, resizes and converts photos without an account. Photos selected through the system file picker and their conversion results are processed on your device. PhotoKit does not send the photo content, EXIF/GPS metadata or conversion results to its own servers or to the advertising SDK. Original files are not modified; source EXIF/GPS metadata is not copied when re-encoding. If you choose files from a cloud storage provider, downloading and saving through that provider is subject to its own policies.",
                    "The selection list is kept in memory while the app is running. Temporary exports are stored in private app cache and deletion is attempted after saving, cancellation or errors. Cache files may remain if the app stops unexpectedly. You can clear PhotoKit's cache or storage in Android settings or uninstall the app. Images and ZIP files you save to a chosen location must be managed and deleted separately.",
                    "The ad-supported release uses a Google AdMob bottom banner and User Messaging Platform (UMP). Google's advertising SDK may collect and share IP addresses (which may indicate approximate location), app and ad interactions, crash logs and diagnostics, and device or account identifiers for advertising, measurement, analytics and fraud prevention. The release declares the Android advertising ID permission. The ads SDK may use the advertising ID and other identifiers subject to device settings and consent. The app has no separate analytics SDK. Advertising SDK data is encrypted in transit using TLS.",
                    "UMP communicates with Google to check region-specific privacy requirements and consent status and to show a consent form if required. PhotoKit does not request ads when they are not permitted or consent checking fails. If a privacy options button is required, it allows you to change your choices. Advertising may vary based on your consent choices and Google settings.",
                    "For the processing, retention, deletion and rights related to data provided to Google, see Google's Privacy Policy (https://policies.google.com/privacy) and Advertising technologies (https://policies.google.com/technologies/ads). Clearing app data or uninstalling does not delete data already held by Google.",
                    "Operator: 1981 Game Studio. For privacy questions, email sdchoi1981@gmail.com. Email addresses and messages are used as needed to answer inquiries and investigate issues and are retained for as long as necessary to handle the inquiry or as required by law. You may request access, correction or deletion of correspondence.",
                    "The standard development debug build includes neither the advertising SDK nor network permissions.",
                    "Test build only: Google Mobile Ads and UMP may communicate with Google for sample ads and consent. No production ads or revenue."
                }; break;
        }
        String text=p[0]+"\n\n"+p[1];
        if(live||test){
            text+="\n\n"+p[2]+"\n\n"+p[3]+"\n\n"+p[4];
            if(test)text+="\n\n"+p[7];
        }else text+="\n\n"+p[6];
        return text+"\n\n"+p[5];
    }
}
