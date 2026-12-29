/* Locale catalog and non-destructive rendering for the management console. */
    'use strict';

    // Each row is: original interface text | English | Traditional Chinese.
    // A missing third column means the original is already Traditional Chinese.
    // Keep protocol names, units, account IDs and hardware payloads unchanged.
    const CONSOLE_TRANSLATIONS = `
IR monitor|IR monitor|紅外線監測
Connect a gateway to see IR readings.|Connect a gateway to see IR readings.|連接網關以查看紅外線訊號。
Waiting for node telemetry|Waiting for node telemetry|等候節點回傳資料
1 = IR detected · 0 = clear · — = unavailable|1 = IR detected · 0 = clear · — = unavailable|1 = 偵測到紅外線 · 0 = 無訊號 · — = 無資料
IR alone cannot identify the neighboring node.|IR alone cannot identify the neighboring node.|單憑紅外線訊號無法識別相鄰節點。
No digital data|No digital data|無數位訊號資料
Stale|Stale|資料逾時
Live|Live|即時
Browser storage is unavailable; settings could not be saved.|Browser storage is unavailable; settings could not be saved.|瀏覽器儲存空間無法使用；設定未儲存。
Browser storage is unavailable; the password was not changed.|Browser storage is unavailable; the password was not changed.|瀏覽器儲存空間無法使用；密碼未變更。
Signed in for this tab; browser session storage is unavailable.|Signed in for this tab; browser session storage is unavailable.|已登入此分頁；瀏覽器工作階段儲存空間無法使用。
To update the default password in another copy, download the updated JavaScript and replace assets/js/management-console.js.|To update the default password in another copy, download the updated JavaScript and replace assets/js/management-console.js.|若要更新另一份控制台的預設密碼，請下載更新的 JavaScript 並替換 assets/js/management-console.js。
Download updated JavaScript|Download updated JavaScript|下載更新的 JavaScript
Could not locate the account in the JavaScript source.|Could not locate the account in the JavaScript source.|無法在 JavaScript 原始碼中找到此帳號。
Downloaded JavaScript with the updated default password.|Downloaded JavaScript with the updated default password.|已下載含更新預設密碼的 JavaScript。
Could not download JavaScript. Serve the console over local HTTP and try again.|Could not download JavaScript. Serve the console over local HTTP and try again.|無法下載 JavaScript。請透過本機 HTTP 開啟控制台後再試。
Live nodes are discovered automatically from gateway telemetry.|Live nodes are discovered automatically from gateway telemetry.|即時節點會根據網關遙測資料自動加入。
Enter two integer coordinates and a two-digit hexadecimal MAC suffix.|Enter two integer coordinates and a two-digit hexadecimal MAC suffix.|請輸入兩個整數座標，以及兩位十六進位的 MAC 尾碼。
Module coordinates must be between -127 and 127.|Module coordinates must be between -127 and 127.|模組座標必須介於 -127 與 127 之間。
This MAC address already belongs to another module.|This MAC address already belongs to another module.|此 MAC 位址已屬於另一個模組。
傳送硬體指令|Send hardware command
Standby (UNO R4 AP)|Standby (UNO R4 AP)|待機（UNO R4 AP）
BASE 基站 (UNO R4 AP 網關)|Base Station (UNO R4 AP Gateway)|基站（UNO R4 AP 網關）
Gateway RX|Gateway RX|網關接收
Gateway TX|Gateway TX|網關傳送
檢視即時網關數據封包終端機|View live gateway packets
注入一筆示範節點遙測封包|Inject a sample node telemetry packet
示範通知：模組 ID-07 連接 UNO 熱點的 Wi-Fi 訊號強度為 -68 dBm。|Demo notice: module ID-07 has a -68 dBm Wi-Fi signal to the UNO access point.
示範通知：控制台已載入，等待 UNO R4 AP 網關連線。|Demo notice: the console has loaded and is waiting for the UNO R4 AP gateway.
通訊與硬體設定|Communication and hardware settings
UNO R4 AP • MQTT • LOCAL NETWORK • MACAU RESERVOIR UNIT 1|UNO R4 AP • MQTT • LOCAL NETWORK • MACAU RESERVOIR UNIT 1|UNO R4 AP • MQTT • 本機網路 • 澳門水庫一號機組
網關連線|Gateway connection
網關串列埠連線|Gateway serial connection
Gateway (Active Stream)|Gateway (Active Stream)|網關（即時數據流）
網關遙測告警|Gateway telemetry alert
硬體通訊資料監視器 (Web Serial / WebSocket)|Hardware data monitor (Web Serial / WebSocket)
暫無通訊紀錄。請連線網關或點擊「注入測試」。|No communication logs yet. Connect the gateway or select “Inject Test Packet”.
網關通訊終端機 (Packet Monitor)|Gateway packet monitor|網關通訊終端機（封包監視器）
檢視與下載網關及節點韌體|View and download gateway and node firmware
網關與節點韌體|Gateway and node firmware
標準傳輸率|Standard baud rate
Legacy gateway .ino|Legacy gateway .ino|舊版網關 .ino
Legacy node .ino|Legacy node .ino|舊版節點 .ino
ESP32 MQTT Node .ino|ESP32 MQTT Node .ino|ESP32 MQTT 節點 .ino
UNO R4 / ESP32 firmware and wiring|UNO R4 / ESP32 firmware and wiring|UNO R4／ESP32 韌體與接線
UNO R4 / MQTT setup|UNO R4 / MQTT setup|UNO R4／MQTT 設定指南
Gateway responded|Gateway responded|網關已應答
連線網關 (USB Serial)|Connect gateway (USB Serial)
斷開網關 (USB)|Disconnect gateway (USB)
Live gateway connected|Live gateway connected|即時網關已連接
Real Hardware Mode|Real hardware mode|實體硬體模式
連線 Wi-Fi 網關|Connect Wi-Fi gateway
連接 UNO R4 AP 的 MQTT 中繼服務或舊版 ESP32 WebSocket 網關。|Connect to the UNO R4 AP's MQTT bridge or legacy ESP32 WebSocket gateway.
UNO R4 AP / MQTT：電腦與 XIAO 節點連接 HexagonSolar-UNO-R4 熱點；電腦固定 IP 為 192.168.4.250，啟動 Mosquitto 及中繼服務。|UNO R4 AP / MQTT: join the computer and XIAO nodes to HexagonSolar-UNO-R4; set the computer to 192.168.4.250 and start Mosquitto and the bridge.
其他裝置需連接 UNO 熱點，並使用電腦的中繼位址。|Other devices must join the UNO access point and use the computer's bridge address.
舊版 ESP-NOW：連接 ESP32 的 HexagonSolar-BaseGateway 熱點，再輸入網關位址。|Legacy ESP-NOW: join the ESP32 HexagonSolar-BaseGateway access point, then enter the gateway address.
HTTPS 頁面需要安全的 wss:// 中繼或 USB Serial；本機 HTTP 可使用 ws://。|HTTPS pages require a secure wss:// bridge or USB Serial; local HTTP can use ws://.
MQTT：每個程式資料夾保留 MqttSettings.h、MqttSupport.h、Secrets.example.h、AccessPointConfig.h 及 AccessPointSecrets.example.h；UNO 另需 UnoAccessPoint.h，節點另需 NodeConfig.h。先閱讀 MQTT 設定指南，確認板型及接腳再上傳。|MQTT: keep MqttSettings.h, MqttSupport.h, Secrets.example.h, AccessPointConfig.h and AccessPointSecrets.example.h in each sketch folder; the UNO also needs UnoAccessPoint.h and nodes need NodeConfig.h. Read the MQTT setup guide and confirm the board and pins before uploading.
跳至主要內容|Skip to main content
運行中|Active
待機中|Idle
離線|Offline
水面智慧浮動太陽能發電系統|Smart Floating Solar Power System
水面太陽能電站|Floating solar station
陣列實驗室|Array Lab
浮動模組陣列|Floating module array
模擬數據|Demo data
即時遙測|Live telemetry
連線中斷|Disconnected
模組讀數|Module readings
遙測摘要|Telemetry summary
平均訊號|Average signal
待處理通知|Pending notifications
即時功率 / W|Live power / W
模擬發電量 / kWh|Demo generation / kWh
歷史示範數據|Demo history
儲能示範數據|Storage demo data
尚無遙測資料|No telemetry yet
沒有符合的結果|No matching results
縮小|Zoom out
放大|Zoom in
重設縮放|Reset zoom
導覽選單|Navigation menu
水面智慧浮動太陽能發電系統 - 管理控制台|Smart Floating Solar Power System — Management Console
Generation System Dashboard 發電系統控制台|Generation System Dashboard|發電系統控制台
System Overview 系統總覽|System Overview|系統總覽
裝置總數 Total Devices|Total Devices|裝置總數
運行中 Active|Active|運行中
待機中 Idle|Idle|待機中
離線 Offline|Offline|離線
Real-time Output 即時輸出|Real-time Output|即時輸出
目前輸出 Current Output|Current Output|目前輸出
尖峰負載 Peak Load|Peak Load|尖峰負載
累計發電 Power Log|Total Generation|累計發電
Network Comm 網絡連接|Network Connection|網絡連接
通訊狀態 Comm Status|Communication Status|通訊狀態
通道協定 Protocol|Protocol|通道協定
數據模式 Mode|Data Mode|數據模式
中繼基站 Gateway|Gateway|中繼基站
已接收封包 Packets|Received Packets|已接收封包
BASE 基站 (ESP-NOW 網關)|Base Station (ESP-NOW Gateway)|基站（ESP-NOW 網關）
SIMULATION 模擬|SIMULATION|模擬模式
HARDWARE LIVE 直連硬體|HARDWARE LIVE|硬體直連
Reservoir Storage 水庫儲存|Reservoir Storage|水庫儲存
Running Status 運行狀態|Operating Status|運行狀態
Daily Generated 日發電量|Daily Generation|日發電量
System Performance 系統效能|System Performance|系統效能
運行時間 Uptime|Uptime|運行時間
平均輸出 Avg Output|Average Output|平均輸出
最後更新 Last Update|Last Updated|最後更新
Device Management 裝置管理|Device Management|裝置管理
Storage Monitor 儲存監控|Storage Monitor|儲存監控
電池陣列 Battery Array|Battery Array|電池陣列
水庫蒸發抑制 Reservoir|Reservoir Evaporation Reduction|水庫蒸發抑制
降溫效益 Cooling|Cooling Benefits|降溫效益
Power Generation Log 發電日誌|Power Generation Log|發電日誌
Alert Log 警報日誌|Alert Log|警報日誌
INFO 一般通知|Information|一般通知
WARNING 警告|Warning|警告
DANGER 危險|Danger|危險
System Settings 系統設定|System Settings|系統設定
基本設定 Basic|Basic Settings|基本設定
外觀|Appearance
跟隨系統|System Default
淺色模式|Light Mode
深色模式|Dark Mode
切換至淺色模式|Switch to light mode
切換至深色模式|Switch to dark mode
通訊設定 ESP-NOW & Hardware|Communication & Hardware|通訊與硬體設定
硬體設定 Buck Circuit|Buck Circuit Settings|降壓電路設定
通知設定 Notification|Notification Settings|通知設定
使用者與身分權限管理 User Accounts & RBAC|User Accounts & Permissions|使用者與身分權限管理
SAVE 儲存變更|Save Changes|儲存變更
使用者帳號 / Username|Username|使用者帳號
密碼 / Password|Password|密碼
原密碼 / Current Password|Current Password|原密碼
新密碼 / New Password|New Password|新密碼
確認新密碼 / Confirm New Password|Confirm New Password|確認新密碼
VERIFY & LOGIN 驗證登入|Verify & Sign In|驗證登入
ACCESS GRANTED 驗證通過|Access Granted|驗證通過
鎖定螢幕 Lock Screen|Lock Screen|鎖定螢幕
安全登出 Logout|Sign Out|安全登出
全權控制 (All)|Full Access|全權控制
系統設定 (Admin)|System Settings|系統設定
硬體開關 (Control)|Hardware Control|硬體開關
裝置新增 (Add Device)|Add Devices|裝置新增
數據檢視 (Read-Only)|View Data (Read-Only)|數據檢視（唯讀）
目前登入中 (Active)|Currently Signed In|目前登入中
Web Serial 傳輸率 (Baud Rate)|Web Serial Baud Rate|Web Serial 傳輸率
基站韌體 (Gateway .ino)|Gateway Firmware (.ino)|基站韌體（.ino）
水面模組 (Solar Node .ino)|Solar Node Firmware (.ino)|水面模組韌體（.ino）
接線與燒錄說明 (Guide)|Wiring & Flashing Guide|接線與燒錄說明
ESP-NOW 實體通訊數據流監視器 (Web Serial / WebSocket Stream)|ESP-NOW Live Data Monitor (Web Serial / WebSocket)|ESP-NOW 實體通訊數據流監視器（Web Serial / WebSocket）
ESP-NOW 通訊終端機 (Packet Monitor)|ESP-NOW Packet Monitor|ESP-NOW 通訊終端機
系統總覽|System Overview
裝置管理|Device Management
儲存監控|Storage Monitor
發電日誌|Generation Log
警報日誌|Alert Log
系統設定|System Settings
現場環境|Site Environment
產生蜂窩|Generate Array
最佳連接路徑|Optimize Connection Path
顯示標籤|Show Labels
ID 模式|ID View|編號模式
功率模式|Power View
溫度模式|Temperature View
訊號模式|Signal View
全部啟動|Enable All
全部停止|Disable All
點擊切換模式|Click to switch mode
連線端點：|Endpoint:
未連接 (模擬模式)|Disconnected (Simulation)
未連接 (模擬模式運行中)|Disconnected (Simulation Running)
連線 ESP32 (USB Serial)|Connect ESP32 (USB Serial)
斷開 ESP32 (USB)|Disconnect ESP32 (USB)
Wi-Fi 網關 (WebSocket)|Wi-Fi Gateway (WebSocket)
檢視即時 ESP-NOW 數據封包終端機|View live ESP-NOW packets
檢視與下載 ESP32 韌體程式碼|View and download ESP32 firmware
模擬注入一筆真實 ESP32 遙測封包|Inject a sample ESP32 telemetry packet
通訊終端|Terminal
ESP32 韌體|ESP32 Firmware
注入測試|Inject Test Packet
整體狀態:|Overall Status:
新增裝置|Add Device
匯出|Export
重新整理|Refresh
裝置 ID|Device ID|裝置編號
座標位置|Coordinates
狀態|Status
電壓 (V)|Voltage (V)
溫度 (°C)|Temperature (°C)
訊號|Signal
發電量 (kWh)|Energy Generated (kWh)
最後回報|Last Report
操作|Actions
總容量|Total Capacity
目前儲存|Stored Energy
充電狀態|Charging Status
充電中|Charging
覆蓋率|Surface Coverage
節水量 (日)|Daily Water Savings
水面溫度|Water Temperature
面板均溫|Average Panel Temperature
對比空氣溫|Compared with Air Temperature
效率提升|Efficiency Improvement
儲能趨勢圖 (近 7 日)|Energy Storage Trend (Last 7 Days)
電池儲存量 (kWh)|Battery Storage (kWh)
實際發電量 (kWh)|Actual Generation (kWh)
今日發電|Generation Today
本週累計|Weekly Total
本月累計|Monthly Total
減碳量|Carbon Reduction
噸 CO₂|tonnes CO₂
時間|Time
輸出電壓 (V)|Output Voltage (V)
輸出電流 (A)|Output Current (A)
效率|Efficiency
警報清單 (點擊確認 / 雙擊過濾)|Alerts (Click to Acknowledge / Double-click to Filter)
全部顯示|Show All
全部確認|Acknowledge All
DANGER 面板過熱|DANGER — Panel Overheating|危險：面板過熱
WARNING 訊號強度下降|WARNING — Weak Signal|警告：訊號強度下降
WARNING 訊號下降|WARNING — Weak Signal|警告：訊號下降
WARNING 電壓波動|WARNING — Voltage Fluctuation|警告：電壓波動
INFO 歐亞路徑完成|INFO — Route Verification Complete|資訊：路徑驗證完成
INFO 系統開機|INFO — System Started|資訊：系統開機
模組 ID-05 面板溫度達到 62.5°C，已超過安全臨界值 (60°C)，請立即檢視散熱狀態。|Module ID-05 has reached 62.5°C, above the 60°C safety threshold. Check cooling immediately.
模組 ID-07 與中繼節點 Base-001 之 ESP-NOW 訊號強度下降至 -68 dBm。|The ESP-NOW signal between module ID-07 and Base-001 has dropped to -68 dBm.
Buck 電路輸出電壓波動幅度 +8.3%，已進行主動調節。|Buck circuit output voltage fluctuated by +8.3%; active regulation was applied.
七橋問題連線驗證成功，模組連接形成閉合歐亞環路，後續巡檢與維護效率已最佳化。|Connection verification succeeded. The modules form a closed route for efficient inspection and maintenance.
水面智慧浮動太陽能發電系統已成功啟動，ESP-NOW 網狀網路初始化完成。|The floating solar power system has started and the ESP-NOW mesh network is initialized.
系統名稱|System Name
管理員 Email|Administrator Email|管理員電子郵件
時區|Time Zone
水面智慧浮動太陽能發電系統 - Macau Reservoir Unit 1|Smart Floating Solar Power System — Macau Reservoir Unit 1|水面智慧浮動太陽能發電系統 — 澳門水庫一號機組
通訊協定|Communication Protocol
中繼 Base MAC 位址|Gateway MAC Address|中繼基站 MAC 位址
ESP32 標準|ESP32 Standard
高速|High Speed
WebSocket 網關位址 (Wi-Fi 模式)|WebSocket Gateway Address (Wi-Fi Mode)
連線 USB Serial|Connect USB Serial
查看 ESP32 韌體|View ESP32 Firmware
輸出電壓 (12V)|Output Voltage (12V)
過壓保護 (OVP)|Overvoltage Protection (OVP)
過溫保護 (OTP)|Overtemperature Protection (OTP)
最大功率點追蹤 MPPT|Maximum Power Point Tracking (MPPT)
Email 通知|Email Notifications|電子郵件通知
預覽 Email|Preview Email|預覽電子郵件
設定 Email 通知 (限管理員)|Configure email notifications (administrators only)|設定電子郵件通知（限管理員）
收件人 Email|Recipient Email|收件人電子郵件
Email 主旨|Email Subject|電子郵件主旨
Email 內容|Email Body|電子郵件內容
Email 通知預覽|Email Notification Preview|電子郵件通知預覽
複製內容|Copy Content
開啟 Email|Open Email|開啟電子郵件
Email 通知內容已複製|Email notification content copied|電子郵件通知內容已複製
請輸入有效的 Email 收件人|Enter a valid email recipient|請輸入有效的電子郵件收件人
已開啟 Email 應用程式|Email app opened|已開啟電子郵件應用程式
此瀏覽器不支援 Web Push 通知|This browser does not support Web Push notifications
瀏覽器已封鎖通知，請在網站設定中重新允許|Notifications are blocked. Re-enable them in site settings.
Web Push 通知已啟用|Web Push notifications enabled
Web Push 通知未啟用|Web Push notifications not enabled
目前沒有未確認通知。|No unacknowledged notifications.
每日摘要報告已準備好，可使用 Email 預覽寄送|Daily summary report is ready. Use Email Preview to send it.|每日摘要報告已準備好，可使用電子郵件預覽寄送
Email 通知尚未啟用|Email notifications are not enabled|電子郵件通知尚未啟用
即時推播 (Web Push)|Push Notifications|即時推播
每日摘要報告|Daily Summary Report
預覽報告|Preview Report
下載報告|Download Report
運行裝置|Active Devices
警報摘要|Alert Summary
每日摘要報告已下載|Daily summary report downloaded
七橋連線驗證 (每日)|Daily Connection Verification
權限：所有系統功能、控制、通訊與設定|Access: All system features, controls, communications and settings
權限：硬體開關、裝置新增、連線路徑|Access: Hardware controls, new devices and connection paths
權限：即時數據與發電日誌檢視|Access: View live data and generation logs
切換至此帳號|Switch to This Account
水面智慧浮動太陽能發電系統 • 操作控制台|Smart Floating Solar Power System • Management Console
帳號或密碼錯誤，請重新輸入。|Incorrect username or password. Please try again.
請輸入使用者帳號|Enter your username
請輸入密碼|Enter your password
顯示/隱藏密碼|Show/hide password
保持登入狀態 (30 天)|Keep me signed in (30 days)
提示|Notice
點擊檢視使用者資訊與登出|View account details and sign out
點擊檢視使用者資訊|View account details
搜尋系統、裝置ID、關鍵字...|Search systems, device IDs, keywords…
訪客唯讀模式|Guest Read-Only Mode
請先產生蜂窩模組！|Generate the solar array first!
至少啟用 2 個以上的模組！|Enable at least two modules!
歐亞迴路找到！長度|Route found! Nodes:|已找到路徑！節點數：
節點 (巡檢路徑已發送至 ESP-NOW)|(Inspection route sent via ESP-NOW)|（巡檢路徑已發送至 ESP-NOW）
未找到連接所有啟用模組的路徑|No route connects all enabled modules.
全部啟動模組|Enable all modules
全部停止模組|Disable all modules
所有裝置已啟動 (ESP-NOW 指令已廣播)|All devices enabled (ESP-NOW command broadcast)
所有裝置已停止 (ESP-NOW 指令已廣播)|All devices disabled (ESP-NOW command broadcast)
切換模組電源|Toggle module power
啟動 ON|enabled|啟動
停止 OFF|disabled|停止
ESP-NOW 指令已下發|ESP-NOW command sent
現場環境監控開關|Toggle site environment monitoring
現場環境監控已開啟|Site environment monitoring enabled
現場環境監控已關閉|Site environment monitoring disabled
是否中斷實體硬體連線並返回模擬模式？|Disconnect the hardware and return to simulation mode?
已切換回模擬模式|Switched to simulation mode
ESP-NOW 基站連線|ESP-NOW gateway connection
ESP-NOW 串列埠連線|ESP-NOW serial connection
不支援 Web Serial API|Web Serial API Not Supported
您的瀏覽器尚未支援或未啟用|Your browser does not support or has not enabled
• 建議使用電腦端|• Use the desktop version of
或|or
瀏覽器。|browser.
• 若使用手機或 Firefox/Safari，請改用|• On mobile or Firefox/Safari, use
連線方式。|to connect.
• 或點選下方「注入測試」以體驗 ESP-NOW 數據封包解析管線！|• Or select “Inject Test Packet” below to try ESP-NOW packet parsing.
模擬硬體封包注入|Inject Sample Hardware Packet
請在瀏覽器彈出視窗選擇 ESP32 串列埠...|Select the ESP32 serial port in the browser dialog…
成功連線 ESP32 基站|Connected to ESP32 gateway
串列埠連線失敗:|Serial connection failed:
ESP32 串列埠已安全中斷|ESP32 serial connection closed
透過 Wi-Fi 無線連接 ESP32 網關中繼基站 (ESP32 AP 預設 IP: 192.168.4.1)|Connect to the ESP32 gateway over Wi-Fi (default ESP32 access point IP: 192.168.4.1)
連線提示：|Connection Tips:
1. 請先確保電腦/手機 Wi-Fi 已連接至 ESP32 基地台熱點：|1. Connect your computer or phone to the ESP32 Wi-Fi access point:
密碼:|Password:
2. 若 ESP32 與電腦在同一個局域網路，請填入 ESP32 的區域 IP 位址 (例如|2. If ESP32 and your computer are on the same local network, enter its local IP address (for example
連線 Wi-Fi 網關|Connect Wi-Fi Gateway
連線 ESP32 Wi-Fi 網關|Connect ESP32 Wi-Fi Gateway
連線中:|Connecting:
成功連線 ESP32 Wi-Fi 網關！|Connected to ESP32 Wi-Fi gateway!
WebSocket 連線異常|WebSocket connection error
連線錯誤:|Connection error:
面板過溫|Panel overheating:
超標 > 60°C|above limit > 60°C
輸出電壓異常:|Abnormal output voltage:
標準 12.0V|nominal 12.0V
ESP-NOW 基站已應答|ESP-NOW gateway responded
ESP-NOW 遙測告警|ESP-NOW Telemetry Alert
今天|Today
已注入|Injected
真實 ESP-NOW 封包|sample ESP-NOW packet|測試 ESP-NOW 封包
電壓:|Voltage:
溫度:|Temperature:
日誌已清空|Logs cleared
終端日誌已清空|Terminal logs cleared
硬體連線中|Hardware Connected
模擬模式中|Simulation Mode
暫無通訊紀錄。請連線實體 ESP32 或點擊「注入測試」。|No communication logs yet. Connect an ESP32 or select “Inject Test Packet”.
輸入 JSON 指令，例如:|Enter a JSON command, e.g.:
發送|Send
注入測試數據|Inject Test Data
清除日誌|Clear Logs
指令已發送|Command sent
原始碼已同步存於專案|Source code is also in the project’s
資料夾中|folder
支援晶片:|Supported chips:
下載程式碼檔案|Download Source File
複製程式碼|Copy Code
ESP32 / ESP-NOW 韌體程式碼與接線指南|ESP32 / ESP-NOW Firmware & Wiring Guide
韌體程式碼已複製至剪貼簿！|Firmware copied to clipboard!
複製失敗，請手動全選複製|Copy failed. Please select and copy manually.
已下載檔案:|Downloaded file:
修改系統硬體與通訊設定 (限管理員)|Modify hardware and communication settings (administrators only)
儲存系統設定 (限管理員)|Save system settings (administrators only)
系統設定已成功儲存|System settings saved
開啟|Enabled:
已關閉|Disabled:
選項|option
硬體 12V 輸出|12V hardware output
過壓保護 OVP|Overvoltage protection (OVP)
過溫保護 OTP|Overtemperature protection (OTP)
MPPT 最大功率追蹤|Maximum power point tracking (MPPT)
Web Push 即時推播|Push notifications|即時推播
每日七橋連線驗證|Daily connection verification
請輸入關鍵字|Enter a search term
查詢關鍵字：|Search term:
比對命中：|Matches:
筆結果|results
匹配裝置：|Matching devices:
未匹配裝置 ID，已於功能選單搜尋相關結果|No matching device IDs; searched the feature menu for related results.
搜尋結果|Search Results
溫度 62.5°C 超標|Temperature 62.5°C exceeds the limit
已主動調節|Actively regulated
通知中心|Notification Center
已跳轉至 系統設定|Opened system settings
權限不足：|Access denied:
無法執行「|cannot perform “
此操作|this action
操作介面已鎖定 • 請輸入|Console locked • Enter the password for
的密碼解鎖|to unlock
控制台已鎖定|Console locked
已成功切換為|Switched to
身分|account
帳號密碼已成功恢復為系統預設值|Account passwords restored to defaults
請輸入完整的使用者帳號與密碼|Enter both your username and password
驗證身分中...|Verifying…
歡迎回來，|Welcome back,
帳號或密碼不正確，請重新檢查後再試|Incorrect username or password. Check and try again.
已切換使用者，請登入新帳號|Please sign in with the new account
已安全登出系統|Signed out successfully
分鐘|minutes
剛登入|Just signed in
使用者角色:|User Role:
登入 IP:|Login IP:
本次連線:|Current Session:
通訊節點:|Communication Node:
授權清單:|Permissions:
鎖定螢幕|Lock Screen
修改密碼|Change Password
切換使用者帳號|Switch Account
使用者資訊與控制|Account Details & Controls
正在修改帳號|Changing password for
之密碼：|:
請輸入原密碼|Enter your current password
請輸入新密碼 (至少 4 位)|Enter a new password (at least 4 characters)
請再次輸入新密碼|Re-enter your new password
確認修改|Confirm Change
修改帳號密碼|Change Account Password
請填寫所有密碼欄位|Complete all password fields
原密碼輸入不正確|Current password is incorrect
新密碼長度需大於 4 位|New password must contain at least 4 characters|新密碼長度至少需 4 位
兩次輸入的新密碼不相符|New passwords do not match
密碼修改成功，下次請使用新密碼登入|Password changed. Use the new password next time you sign in.
密碼已更新並儲存在此瀏覽器。|Password updated and stored in this browser.
若要把新密碼寫入 HTML 預設值，請下載已更新的單檔 HTML。|To write the new password into the HTML defaults, download the updated single-file HTML.
儲存方式：加鹽雜湊密碼，不包含明文密碼|Storage: salted password hash, no plain-text password included
下載已更新 HTML|Download Updated HTML
密碼已更新|Password Updated
無法在 HTML 中找到此帳號密碼欄位|Could not find this account password field in the HTML.
已產生包含新密碼的 HTML 檔案|Generated an HTML file with the new password.
產生 HTML 檔案失敗|Failed to generate HTML file
輸入密碼切換|Enter Password to Switch
切換至|Switch to
需要輸入此帳號密碼。|requires this account password.
帳號密碼 / Account Password|Account Password|帳號密碼
密碼|password|密碼
驗證切換權限|Verify Switch Permission
確認切換|Confirm Switch
請輸入帳號密碼|Enter the account password
密碼輸入不正確，無法切換帳號|Incorrect password. Account switch blocked.
秒前|seconds ago
分鐘前|minutes ago
小時前|hours ago
檢視|View
啟動/停止|Enable/Disable
移除|Remove
發電功率|Power Output
面板溫度|Panel Temperature
韌體版本|Firmware Version
MAC 位址：|MAC Address:
ESP32 晶片：|ESP32 Chip:
Buck 電路：|Buck Circuit:|降壓電路：
LM2596 降壓穩壓 12V / 5A|LM2596 Step-down Regulator 12V / 5A
太陽能板：|Solar Panel:
單晶 18V / 20W (六角蜂巢造型)|Monocrystalline 18V / 20W (Hexagonal)
設定已套用|settings applied
套用設定|Apply Settings
定位|Locate
裝置詳情|Device Details
切換裝置開關|Toggle device power
ESP-NOW 指令已發送|ESP-NOW command sent
狀態已切換|status changed
刪除裝置 (限管理員)|Remove device (administrators only)
確定移除|Remove device
已從管理列表移除|removed from the device list
新裝置座標 (q, r)|New Device Coordinates (q, r)
ESP32 MAC 最後 2 碼|Last 2 Digits of ESP32 MAC
初始狀態|Initial Status
停用|Disabled
啟用|Enabled
確認新增|Add Device
新增六角模組裝置|Add Hexagonal Module
新裝置|New device
已新增成功|added successfully
裝置列表已匯出 CSV|Device list exported to CSV
裝置列表已重新整理|Device list refreshed
已確認：|Acknowledged:
已取消確認：|Acknowledgment removed:
所有警報已確認|All alerts acknowledged
已篩選 INFO 等級通知|Showing information alerts|已篩選一般通知
已篩選 WARNING 等級通知|Showing warnings|已篩選警告通知
已篩選 DANGER 等級通知|Showing danger alerts|已篩選危險通知
已顯示全部警報|Showing all alerts
正常|Normal
儲存資訊|Storage information
已顯示即時資料|Live data displayed
水面智慧浮動太陽能發電系統|Smart Floating Solar Power System
操作控制台|Management Console
清除|Clear
取消|Cancel
關閉|Close
模組|Module
裝置|Device
已啟動 ON|enabled|已啟動
已停止 OFF|disabled|已停止
。|.
，|,
：|:
「|“
」|”
！|!
？|?
Notifications|Notifications|通知
Settings|Settings|設定
Admin User|Admin User|管理員
System Administrator|System Administrator|系統管理員
Administrator|Administrator|管理員
Field Maintenance Engineer|Field Maintenance Engineer|現場維護工程師
Field Maintenance Operator|Field Maintenance Operator|現場維護操作員
Field Engineer|Field Engineer|現場工程師
Public Viewer (Read-Only)|Public Viewer (Read-Only)|一般訪客（唯讀）
Guest Viewer|Guest Viewer|訪客
Operator|Operator|操作員
Guest|Guest|訪客
ADMIN|ADMIN|管理員
OPERATOR|OPERATOR|操作員
GUEST|GUEST|訪客
CONSOLE LOCKED|CONSOLE LOCKED|控制台已鎖定
ESP-NOW • Channel 1 • Unencrypted • MACAU RESERVOIR UNIT 1|ESP-NOW • Channel 1 • Unencrypted • MACAU RESERVOIR UNIT 1|ESP-NOW • 頻道 1 • 未加密 • 澳門水庫一號機組
UTC+08:00 Macau Standard Time|UTC+08:00 Macau Standard Time|UTC+08:00 澳門標準時間
Macau Base Relay|Macau Base Relay|澳門基站中繼
Mobile Gateway|Mobile Gateway|行動網關
Guest Network|Guest Network|訪客網絡
Standby (ESP-NOW)|Standby (ESP-NOW)|待機（ESP-NOW）
Standby (Simulation)|Standby (Simulation)|待機（模擬模式）
Simulation Mode|Simulation Mode|模擬模式
Real Hardware Mode (ESP32)|Real Hardware Mode (ESP32)|實體硬體模式（ESP32）
ESP32 Connected|ESP32 Connected|ESP32 已連接
ESP-NOW Active (Live)|ESP-NOW Active (Live)|ESP-NOW 即時連線
ESP-NOW Gateway (Active Stream)|ESP-NOW Gateway (Active Stream)|ESP-NOW 網關（即時數據流）
Active Nodes|Active Nodes|運行節點
ESP-NOW RX|ESP-NOW RX|ESP-NOW 接收
ESP-NOW TX|ESP-NOW TX|ESP-NOW 傳送
Latency|Latency|延遲
pkts|pkts|封包
Load:|Load:|負載：
Capacity:|Capacity:|容量：
In-Use|In-Use|使用中
Idle:|Idle:|待機：
Normal|Normal|正常
Just Now!|Just Now!|剛剛更新
Mon|Mon|週一
Tue|Tue|週二
Wed|Wed|週三
Thu|Thu|週四
Fri|Fri|週五
Sat|Sat|週六
Sun|Sun|週日
ONLINE|ONLINE|在線
OFFLINE|OFFLINE|離線
WARNING|WARNING|警告
DANGER|DANGER|危險
INFO|INFO|資訊
ON|ON|啟動
OFF|OFF|停止
Active|Active|運行中
Device:|Device:|裝置：
Location:|Location:|位置：
Voltage:|Voltage:|電壓：
System:|System:|系統：
Path Verification|Path Verification|路徑驗證
Nodes:|Nodes:|節點：
Edges:|Edges:|連線：
Generation System|Generation System|發電系統
WebSocket URL|WebSocket URL|WebSocket 網址
ESP-NOW star network|ESP-NOW star network|ESP-NOW 星狀網路
Language|Language|語言
ESP32 接收中繼基站韌體 - Base Station Gateway|ESP32 Base Station Gateway Firmware|ESP32 接收中繼基站韌體
ESP32 水面浮動太陽能節點韌體 - Solar Node|ESP32 Floating Solar Node Firmware|ESP32 水面浮動太陽能節點韌體
檔案:|File:
輸出 JSON 給 Web Serial API|Output JSON to the Web Serial API
解析下行指令並轉發 ESP-NOW|Parse downstream commands and forward via ESP-NOW
DeviceID,Coordinate,Status,Voltage,Temperature,Signal,Power,LastReport|DeviceID,Coordinate,Status,Voltage,Temperature,Signal,Power,LastReport|裝置編號,座標,狀態,電壓,溫度,訊號,發電量,最後回報
[SYS] Web Serial port opened successfully at|[SYS] Web Serial port opened successfully at|[系統] Web Serial 串列埠已開啟，傳輸率
[ERR] Serial error:|[ERR] Serial error:|[錯誤] 串列埠錯誤：
[ERR] Read stream error:|[ERR] Read stream error:|[錯誤] 數據流讀取錯誤：
[SYS] USB Serial port disconnected.|[SYS] USB Serial port disconnected.|[系統] USB Serial 串列埠已中斷。
[SYS] Connecting WebSocket to|[SYS] Connecting WebSocket to|[系統] 正在連接 WebSocket：
[SYS] WebSocket connected successfully.|[SYS] WebSocket connected successfully.|[系統] WebSocket 已成功連接。
[ERR] WebSocket error:|[ERR] WebSocket error:|[錯誤] WebSocket 錯誤：
[SYS] WebSocket connection closed.|[SYS] WebSocket connection closed.|[系統] WebSocket 連線已關閉。
[SYS] WebSocket disconnected.|[SYS] WebSocket disconnected.|[系統] WebSocket 已中斷。
Serial Write Err:|Serial Write Err:|串列埠寫入錯誤：
WebSocket Send Err:|WebSocket Send Err:|WebSocket 傳送錯誤：
[ACK] Command sent to target node|[ACK] Command sent to target node|[確認] 指令已發送至目標節點
Success:|Success:|成功：
CONNECTED ENERGY|CONNECTED ENERGY|智慧能源聯網
MACAU / ARRAY 01|MACAU / ARRAY 01|澳門／一號陣列
ARRAY / 01|ARRAY / 01|陣列／01
HEXAGON ARRAY|HEXAGON ARRAY|六角模組陣列
MODULES|MODULES|個模組
SIM|SIM|模擬
LIVE|LIVE|即時
STALE|STALE|資料逾時
DISCONNECTED 已斷線|DISCONNECTED|已斷線
STALE DATA 遙測逾時|STALE DATA|遙測逾時
Hardware disconnected|Hardware disconnected|硬體已斷線
Live link stale|Live link stale|即時連線資料逾時
Telemetry timeout|Telemetry timeout|遙測資料逾時
No gateway packets received recently|No gateway packets received recently|近期未收到網關封包
Disconnected|Disconnected|已斷線
Live telemetry stream active|Live telemetry stream active|即時遙測資料流已啟用
未連接 (保留最後實測資料)|Disconnected (Last Readings Retained)|未連接（保留最後實測資料）
Live telemetry|Live telemetry|即時遙測
Simulation sample|Simulation sample|模擬範例數據
Simulation|Simulation|模擬模式
stale|stale|逾時
資料來源：|Data Source:
Hall D0–D5：|Hall D0–D5:|霍爾感測 D0–D5：
Analog Hall readings|Analog Hall readings|類比霍爾讀數
Raw ADC|Raw ADC|原始 ADC 數值
Pin|Pin|接腳
Voltage|Voltage|電壓
Measurement status|Measurement status|測量狀態
Measured|Measured|已測量
Baseline:|Baseline:|基準電壓：
Presence:|Presence:|磁鐵偵測：
Not configured|Not configured|尚未設定
UNKNOWN|UNKNOWN|未知
Live ADC samples|Live ADC samples|即時 ADC 讀數
Last ADC readings; not current|Last ADC readings; not current|最後的 ADC 讀數；目前無即時資料
Demo ADC samples; not a sensor reading|Demo ADC samples; not a sensor reading|示範 ADC 數據；並非感測器讀數
Voltage calibration unavailable|Voltage calibration unavailable|無可用電壓校準資料
No ADC on this pin|No ADC on this pin|此接腳不支援 ADC
ADC2 unsupported on ESP32-C3|ADC2 unsupported on ESP32-C3|ESP32-C3 不支援可靠的 ADC2 讀取
ADC read error|ADC read error|ADC 讀取錯誤
ADC saturated; voltage may be clipped|ADC saturated; voltage may be clipped|ADC 已飽和；電壓讀數可能受限
Hall presence unknown; check analog setup|Hall presence unknown; check analog setup|磁鐵偵測狀態未知；請檢查類比設定
Invalid analog Hall data; readings unavailable.|Invalid analog Hall data; readings unavailable.|類比霍爾資料無效；無可用讀數。
Raw ADC counts and calibrated voltage are not calibrated magnetic-field strength. Unknown presence cannot be used for pairing.|Raw ADC counts and calibrated voltage are not calibrated magnetic-field strength. Unknown presence cannot be used for pairing.|原始 ADC 數值與校準電壓不代表已校準的磁場強度。未知的磁鐵偵測狀態不能用於配對。
Hall presence is unavailable or changed. Check the analog baseline and restart pairing.|Hall presence is unavailable or changed. Check the analog baseline and restart pairing.|磁鐵偵測狀態無法使用或已變更。請檢查類比基準電壓，然後重新配對。
Neighbor detection:|Neighbor detection:|鄰接模組偵測：
Neighbor inferred from ADC changes|Neighbor inferred from ADC changes|由 ADC 變化推定的鄰接模組
Keep the edges separated for live readings, then attach one pair. ADC pairing is automatic.|Keep the edges separated for live readings, then attach one pair. ADC pairing is automatic.|保持邊緣分開並等待即時讀數，然後連接一對。ADC 配對會自動進行。
ADC changes detected. Keep the two edges attached while the detection window finishes.|ADC changes detected. Keep the two edges attached while the detection window finishes.|已偵測到 ADC 變化。請保持兩條邊連接，等待偵測時限結束。
No matching ADC change arrived on a second module. Detach the edges and try again.|No matching ADC change arrived on a second module. Detach the edges and try again.|第二個模組未出現對應的 ADC 變化。請分開邊緣後再試。
Pairings are saved only in this browser. After reloading, reconnect ADC pairs from separated readings; reconfirm digital pairs.|Pairings are saved only in this browser. After reloading, reconnect ADC pairs from separated readings; reconfirm digital pairs.|配對只儲存在此瀏覽器。重新載入後，請先分開再連接 ADC 配對；數位配對則需重新確認。
Neighbor pairing created from simultaneous ADC changes.|Neighbor pairing created from simultaneous ADC changes.|已根據同步 ADC 變化建立鄰接配對。
Raw ADC counts and calibrated voltage are not calibrated magnetic-field strength. Live raw ADC changes can be used for neighbor pairing.|Raw ADC counts and calibrated voltage are not calibrated magnetic-field strength. Live raw ADC changes can be used for neighbor pairing.|原始 ADC 數值與校準電壓不代表已校準的磁場強度。即時原始 ADC 變化可用於鄰接配對。
Analog neighbors are inferred from simultaneous ADC changes. Connect one pair at a time and check module labels. Display positions are configured coordinates.|Analog neighbors are inferred from simultaneous ADC changes. Connect one pair at a time and check module labels. Display positions are configured coordinates.|類比鄰接模組由同步 ADC 變化推定。每次只連接一對，並核對模組標籤。畫面位置使用預先設定的座標。
Analog modules pair automatically when exactly two edges on different modules show sustained raw ADC changes within 1.5 seconds.|Analog modules pair automatically when exactly two edges on different modules show sustained raw ADC changes within 1.5 seconds.|當不同模組的兩條邊在 1.5 秒內出現持續的原始 ADC 變化時，類比模組會自動配對。
Connect the gateway and keep the target edges separated while live readings arrive.|Connect the gateway and keep the target edges separated while live readings arrive.|連接網關，保持目標邊緣分開，並等待即時讀數。
Attach one pair of edges. Keep all other connections unchanged.|Attach one pair of edges. Keep all other connections unchanged.|連接一對邊緣。保持所有其他連接不變。
The neighbor link appears automatically after the detection window. Digital Hall switches still use Start pairing and Confirm pairing.|The neighbor link appears automatically after the detection window. Digital Hall switches still use Start pairing and Confirm pairing.|偵測時限結束後會自動顯示鄰接連線。數位霍爾開關仍使用「開始配對」及「確認配對」。
ADC detection threshold: 120 counts. D0–D2 support analog readings on XIAO ESP32-C3. To capture new separated readings, detach the target edges and select Start pairing.|ADC detection threshold: 120 counts. D0–D2 support analog readings on XIAO ESP32-C3. To capture new separated readings, detach the target edges and select Start pairing.|ADC 偵測門檻：120。XIAO ESP32-C3 的 D0–D2 支援類比讀數。若要重新擷取分開時的讀數，請分開目標邊緣，再選取「開始配對」。
Neighbor pairings|Neighbor pairings|鄰接配對記錄
No neighbor pairings yet.|No neighbor pairings yet.|尚無鄰接配對記錄。
ADC pairing infers a connection from correlated measurements. Moving an unrelated magnet can also trigger it. Connect one pair at a time and check the module labels. A saved ADC link needs a new separated reading after reloading or reconnecting.|ADC pairing infers a connection from correlated measurements. Moving an unrelated magnet can also trigger it. Connect one pair at a time and check the module labels. A saved ADC link needs a new separated reading after reloading or reconnecting.|ADC 配對根據相關讀數推定連接，移動其他磁鐵也可能觸發。請每次只連接一對並核對模組標籤。重新載入或連線後，已儲存的 ADC 配對需要新的分開讀數。
Pair neighbors|Pair neighbors|配對鄰接模組
Guided pairing available|Guided pairing available|可使用引導配對
Detected; use guided pairing|Detected; use guided pairing|已偵測；請使用引導配對
Paired by operator; Hall active|Paired by operator; Hall active|已由操作員配對；霍爾仍偵測到磁鐵
Saved pairing; confirm again|Saved pairing; confirm again|已儲存的配對；請重新確認
Pairing inactive; confirm again|Pairing inactive; confirm again|配對已失效；請重新確認
Guided pairings are checked by the operator and monitored by Hall sensors. Automatic confirmation requires optional edge identity hardware. Display positions are configured coordinates.|Guided pairings are checked by the operator and monitored by Hall sensors. Automatic confirmation requires optional edge identity hardware. Display positions are configured coordinates.|引導配對由操作員核對，並由霍爾感測器持續監測。自動確認需加裝選配的邊緣識別硬體。畫面位置使用預先設定的座標。
Guided neighbor pairing (no extra hardware)|Guided neighbor pairing (no extra hardware)|引導式鄰接模組配對（無需新增硬體）
Use the existing Hall sensors to pair modules one connection at a time. Check the physical module labels before confirming; Hall sensors cannot read a module ID.|Use the existing Hall sensors to pair modules one connection at a time. Check the physical module labels before confirming; Hall sensors cannot read a module ID.|使用現有霍爾感測器，逐一配對模組連接。確認前請核對實體模組標籤；霍爾感測器無法讀取模組編號。
Keep all modules online. Detach the two target edges, then select Start pairing.|Keep all modules online. Detach the two target edges, then select Start pairing.|保持所有模組連線。先分開要配對的兩條邊，再選取「開始配對」。
Attach exactly one pair of edges and keep all other connections unchanged.|Attach exactly one pair of edges and keep all other connections unchanged.|只連接一對邊緣，保持其他連接不變。
Check the two module labels shown below, then select Confirm pairing.|Check the two module labels shown below, then select Confirm pairing.|核對下方顯示的兩個實體模組標籤，再選取「確認配對」。
Start pairing|Start pairing|開始配對
Restart pairing|Restart pairing|重新開始配對
Confirm pairing|Confirm pairing|確認配對
Cancel pending pairing|Cancel pending pairing|取消正在進行的配對
Operator pairings|Operator pairings|操作員配對記錄
Reconfirm after checking module labels|Reconfirm after checking module labels|核對實體模組標籤後重新確認
Forget|Forget|移除配對
No operator pairings yet.|No operator pairings yet.|尚無操作員配對記錄。
Browser storage is unavailable; changes are only active for this session.|Browser storage is unavailable; changes are only active for this session.|瀏覽器儲存空間無法使用；變更只在本次工作階段生效。
Pairings are saved only in this browser. Reloading requires checking the labels and reconfirming.|Pairings are saved only in this browser. Reloading requires checking the labels and reconfirming.|配對只儲存在此瀏覽器。重新載入後，必須核對標籤並重新確認。
Pairings are confirmed by the operator. Detaching, rebooting, stale data or a lost gateway connection requires explicit reconfirmation. A quick swap between telemetry reports may go undetected; always check the module labels after rearranging the array.|Pairings are confirmed by the operator. Detaching, rebooting, stale data or a lost gateway connection requires explicit reconfirmation. A quick swap between telemetry reports may go undetected; always check the module labels after rearranging the array.|配對由操作員確認。分開模組、重新啟動、資料逾時或網關斷線後，都必須重新確認。兩次遙測之間的快速交換可能無法偵測；調整陣列後務必核對實體標籤。
Attach exactly one pair of module edges.|Attach exactly one pair of module edges.|請只連接一對模組邊緣。
Two edges detected; keep them attached while readings settle.|Two edges detected; keep them attached while readings settle.|已偵測到兩條邊；請保持連接並等待讀數穩定。
Check both physical module labels, then confirm this pairing.|Check both physical module labels, then confirm this pairing.|請核對兩個實體模組標籤，再確認此配對。
Connect a real USB or WebSocket gateway before pairing.|Connect a real USB or WebSocket gateway before pairing.|配對前請連接實體 USB 或 WebSocket 網關。
A module is unavailable. Check the gateway and try again.|A module is unavailable. Check the gateway and try again.|有模組無法使用。請檢查網關後再試。
Module telemetry is stale. Wait for fresh reports and try again.|Module telemetry is stale. Wait for fresh reports and try again.|模組遙測已逾時。請等待新資料後再試。
A module identity changed. Check the physical labels again.|A module identity changed. Check the physical labels again.|模組識別資料已變更。請重新核對實體標籤。
A module restarted. Check the physical labels again.|A module restarted. Check the physical labels again.|有模組重新啟動。請重新核對實體標籤。
An edge detached. Check the labels and reconfirm before using this pairing.|An edge detached. Check the labels and reconfirm before using this pairing.|有邊緣已分開。使用此配對前，請核對標籤並重新確認。
The set of modules changed. Restart pairing with all modules online.|The set of modules changed. Restart pairing with all modules online.|模組清單已變更。請讓所有模組連線後重新配對。
More than two edges changed. Detach the target pair and restart.|More than two edges changed. Detach the target pair and restart.|有超過兩條邊變更。請分開目標邊緣後重新開始。
Both changed edges belong to one module. Detach them and restart.|Both changed edges belong to one module. Detach them and restart.|兩條變更的邊屬於同一模組。請先分開，再重新開始。
An edge already belongs to a saved pairing. Forget it first if the arrangement changed.|An edge already belongs to a saved pairing. Forget it first if the arrangement changed.|此邊緣已有配對記錄。若排列已變更，請先移除舊配對。
These modules already have a pairing. Check the saved pair first.|These modules already have a pairing. Check the saved pair first.|這兩個模組已有配對。請先檢查既有記錄。
Pairing timed out. Detach the target pair and start again.|Pairing timed out. Detach the target pair and start again.|配對已逾時。請分開目標邊緣後重新開始。
Check the physical module labels and explicitly reconfirm.|Check the physical module labels and explicitly reconfirm.|請核對實體模組標籤，然後重新確認。
The saved pairing is invalid.|The saved pairing is invalid.|儲存的配對無效。
This pairing is no longer available.|This pairing is no longer available.|此配對已無法使用。
Wait for two stable edge detections before confirming.|Wait for two stable edge detections before confirming.|請等待兩條邊的偵測結果穩定後再確認。
Finish or cancel the current pairing first.|Finish or cancel the current pairing first.|請先完成或取消目前的配對。
At least two modules need fresh live Hall reports.|At least two modules need fresh live Hall reports.|至少需要兩個模組提供最新的即時霍爾資料。
Pairing cancelled.|Pairing cancelled.|配對已取消。
Detach the target pair, start pairing, then attach only those two edges.|Detach the target pair, start pairing, then attach only those two edges.|請先分開目標邊緣、開始配對，再只連接這一對邊緣。
Guided pairing is unavailable. Reload the console.|Guided pairing is unavailable. Reload the console.|無法使用引導配對。請重新載入控制台。
Operator pairing saved in this browser.|Operator pairing saved in this browser.|操作員配對已儲存在此瀏覽器。
Pairing active for this session; browser storage is unavailable.|Pairing active for this session; browser storage is unavailable.|配對只在本次工作階段生效；瀏覽器儲存空間無法使用。
Operator pairing reconfirmed.|Operator pairing reconfirmed.|操作員配對已重新確認。
Operator pairing forgotten.|Operator pairing forgotten.|操作員配對已移除。
Pairing removed for this session; browser storage could not be updated.|Pairing removed for this session; browser storage could not be updated.|配對已在本次工作階段移除；無法更新瀏覽器儲存資料。
Neighbor detection wiring|Neighbor detection wiring|鄰接模組偵測接線
No live identity data|No live identity data|尚無即時識別資料
Gateway disconnected|Gateway disconnected|網關已斷線
Node offline|Node offline|本模組已離線
Node telemetry stale|Node telemetry stale|本模組遙測已逾時
Hall data unavailable|Hall data unavailable|無可用霍爾資料
Detected; identity hardware disabled|Detected; identity hardware disabled|已偵測；識別硬體未啟用
Detected; identity hardware error|Detected; identity hardware error|已偵測；識別硬體發生錯誤
Detected; identity hardware unavailable|Detected; identity hardware unavailable|已偵測；無可用識別硬體
Detected; awaiting identity|Detected; awaiting identity|已偵測；等待識別資料
Invalid neighbor data|Invalid neighbor data|鄰接模組資料無效
Invalid node identity|Invalid node identity|本模組識別資料無效
Neighbor identity stale|Neighbor identity stale|鄰接識別資料已逾時
Neighbor telemetry stale|Neighbor telemetry stale|鄰接模組遙測已逾時
Waiting for peer telemetry|Waiting for peer telemetry|等待對端遙測資料
Waiting for peer confirmation|Waiting for peer confirmation|等待對端確認
Neighbor offline|Neighbor offline|鄰接模組已離線
Identity conflict|Identity conflict|識別資料不一致
Hall state conflict|Hall state conflict|霍爾狀態不一致
Confirmed|Confirmed|已確認
Ready|Ready|已就緒
Disabled; install and enable edge identity hardware|Disabled; install and enable edge identity hardware|未啟用；請安裝並啟用邊緣識別硬體
Identity hardware error|Identity hardware error|識別硬體發生錯誤
Identity hardware unavailable|Identity hardware unavailable|無可用識別硬體
Confirmed neighbors require matching identities and active Hall sensors on both modules. Display positions are configured coordinates.|Confirmed neighbors require matching identities and active Hall sensors on both modules. Display positions are configured coordinates.|兩端識別資料吻合且霍爾均偵測到磁鐵，才確認為相鄰模組。畫面位置使用預先設定的座標。
Live route execution is unavailable: neighboring modules can be detected, but no inspection robot or route executor is configured.|Live route execution is unavailable: neighboring modules can be detected, but no inspection robot or route executor is configured.|實體路徑尚無法執行：系統可偵測鄰接模組，但尚未設定巡檢機器人或路徑執行裝置。
D6–D8 configuration：|D6–D8 Configuration:|D6–D8 編號設定：
Manual / unavailable|Manual / unavailable|手動設定／無可用資料
Power control：|Power Control:|電源控制：
Configured|Configured|已設定
Unavailable|Unavailable|無法使用
DETECTED|DETECTED|已偵測
clear|clear|未偵測
grounded|grounded|接地
Hall states report magnet/contact detection. Neighbor identities and physical routing require a configured map.|Hall states report magnet/contact detection. Neighbor identities and physical routing require a configured map.|霍爾狀態表示磁鐵或接觸偵測結果；鄰接節點識別與實體路徑需先設定對應圖。
Simulation: all modules enabled.|Simulation: all modules enabled.|模擬模式：所有模組已啟動。
Simulation: all modules disabled.|Simulation: all modules disabled.|模擬模式：所有模組已停止。
Simulation route|Simulation route|模擬路徑
Simulation data is active until hardware telemetry is connected|Simulation data is active until hardware telemetry is connected|接上硬體遙測前使用模擬數據
Live route planning is unavailable: Hall sensors detect contact, but do not identify neighboring nodes. Configure a physical map first.|Live route planning is unavailable: Hall sensors detect contact, but do not identify neighboring nodes. Configure a physical map first.|無法規劃實體路徑：霍爾感測器只能偵測接觸，無法辨識鄰接節點。請先設定實體對應圖。
Disconnect hardware? The last real readings will be retained.|Disconnect hardware? The last real readings will be retained.|是否中斷硬體連線？最後的實測讀數將予保留。
Hardware disconnected; last real readings retained.|Hardware disconnected; last real readings retained.|硬體已斷線；已保留最後實測讀數。
USB Serial requires desktop Chrome/Edge on HTTPS or localhost. Use the local HTTP console with the Wi-Fi gateway otherwise.|USB Serial requires desktop Chrome/Edge on HTTPS or localhost. Use the local HTTP console with the Wi-Fi gateway otherwise.|USB Serial 需使用桌面版 Chrome／Edge，並以 HTTPS 或 localhost 開啟。其他情況請透過本機 HTTP 控制台連接 Wi-Fi 網關。
HTTPS cannot connect to an insecure ws:// gateway. Open this console via local HTTP for Wi-Fi, or use USB Serial on HTTPS.|HTTPS cannot connect to an insecure ws:// gateway. Open this console via local HTTP for Wi-Fi, or use USB Serial on HTTPS.|HTTPS 無法連接未加密的 ws:// 網關。Wi-Fi 連線請以本機 HTTP 開啟控制台，或在 HTTPS 下使用 USB Serial。
2. The gateway uses its own access point on channel 1. Open this console over local HTTP for|2. The gateway uses its own access point on channel 1. Open this console over local HTTP for|2. 網關使用頻道 1 的獨立熱點。請以本機 HTTP 開啟控制台以連接
; an HTTPS page requires USB Serial or a separately configured secure WebSocket proxy. Router/LAN station mode is not enabled.|; an HTTPS page requires USB Serial or a separately configured secure WebSocket proxy. Router/LAN station mode is not enabled.|；HTTPS 頁面需使用 USB Serial 或另外設定的加密 WebSocket 代理。目前未啟用路由器／區域網路連線模式。
Power control unavailable: configure a relay output in the node firmware first.|Power control unavailable: configure a relay output in the node firmware first.|無法控制電源：請先在節點韌體中設定繼電器輸出。
Test injection is disabled in a hardware session. Reload the page for a separate demo.|Test injection is disabled in a hardware session. Reload the page for a separate demo.|硬體工作階段不允許注入測試數據。請重新載入頁面以使用獨立模擬環境。
Command sent; awaiting gateway acknowledgement.|Command sent; awaiting gateway acknowledgement.|指令已傳送，正在等待網關確認。
Enter a valid JSON command.|Enter a valid JSON command.|請輸入有效的 JSON 指令。
Gateway .ino|Gateway .ino|基站 .ino
Solar Node .ino|Solar Node .ino|太陽能節點 .ino
Gateway SolarProtocol.h|Gateway SolarProtocol.h|基站 SolarProtocol.h
Node SolarProtocol.h|Node SolarProtocol.h|節點 SolarProtocol.h
README / Wiring|README / Wiring|README／接線指南
ESP32 / ESP-NOW firmware and wiring|ESP32 / ESP-NOW firmware and wiring|ESP32／ESP-NOW 韌體與接線
Loading repository firmware...|Loading repository firmware...|正在載入專案韌體…
Keep each sketch's .ino, configuration header and SolarProtocol.h together in its sketch folder. Read README and confirm the board/pin configuration before flashing.|Keep each sketch's .ino, configuration header and SolarProtocol.h together in its sketch folder. Read README and confirm the board/pin configuration before flashing.|請將每個程式的 .ino、設定標頭及 SolarProtocol.h 放在同一程式資料夾中。燒錄前請閱讀 README 並確認開發板與接腳設定。
Download file|Download file|下載檔案
Copy source|Copy source|複製原始碼
Close|Close|關閉
Could not load source (|Could not load source (|無法載入原始碼（
). Open the firmware/ folder locally, or serve this console over HTTP/HTTPS. The file link above opens the actual source.|). Open the firmware/ folder locally, or serve this console over HTTP/HTTPS. The file link above opens the actual source.|）。請在本機開啟 firmware/ 資料夾，或以 HTTP／HTTPS 執行控制台。上方連結可開啟實際原始碼。
Firmware source copied.|Firmware source copied.|韌體原始碼已複製。
Cannot copy source:|Cannot copy source:|無法複製原始碼：
Cannot download source:|Cannot download source:|無法下載原始碼：
. Use the source link.|. Use the source link.|。請使用原始碼連結。
Downloaded:|Downloaded:|已下載：
average|average|平均
需檢查|Needs Inspection
Command failed for node #|Command failed for node #|節點指令失敗，編號：
not acknowledged|not acknowledged|未收到確認
Gateway error|Gateway error|網關錯誤
Gateway rejected the command|Gateway rejected the command|網關拒絕執行指令
[SYS] Web Serial port opened at|[SYS] Web Serial port opened at|[系統] Web Serial 串列埠已開啟，傳輸率
[ERR] Serial connection:|[ERR] Serial connection:|[錯誤] 串列埠連線：
Serial connection failed:|Serial connection failed:|串列埠連線失敗：
[ERR] Oversized serial line discarded until newline.|[ERR] Oversized serial line discarded until newline.|[錯誤] 串列埠資料行過長，已捨棄至換行處。
[ERR] Serial read:|[ERR] Serial read:|[錯誤] 串列埠讀取：
[ERR] Serial stream ended; reconnect the gateway.|[ERR] Serial stream ended; reconnect the gateway.|[錯誤] 串列資料流已結束，請重新連接網關。
[ERR] Serial close:|[ERR] Serial close:|[錯誤] 串列埠關閉：
[SYS] WebSocket connected.|[SYS] WebSocket connected.|[系統] WebSocket 已連接。
[ERR] Oversized WebSocket message discarded.|[ERR] Oversized WebSocket message discarded.|[錯誤] WebSocket 訊息過長，已捨棄。
[ERR] Oversized WebSocket line discarded.|[ERR] Oversized WebSocket line discarded.|[錯誤] WebSocket 資料行過長，已捨棄。
[ERR] WebSocket connection:|[ERR] WebSocket connection:|[錯誤] WebSocket 連線：
[ERR] Automatic reconnect exhausted; check the gateway Wi-Fi.|[ERR] Automatic reconnect exhausted; check the gateway Wi-Fi.|[錯誤] 自動重連次數已用盡，請檢查網關 Wi-Fi。
[ERR] Power command blocked: no confirmed relay output or stale node.|[ERR] Power command blocked: no confirmed relay output or stale node.|[錯誤] 電源指令已封鎖：未確認繼電器輸出或節點資料已逾時。
[SYS] Command recorded locally. No live hardware transport is connected.|[SYS] Command recorded locally. No live hardware transport is connected.|[系統] 指令已記錄於本機，目前未連接實體硬體通道。
[ERR] Ignored telemetry with invalid node ID.|[ERR] Ignored telemetry with invalid node ID.|[錯誤] 遙測資料的節點編號無效，已忽略。
waiting for application acknowledgement.|waiting for application acknowledgement.|正在等待節點應用程式確認。
[ACK] Node #|[ACK] Node #|[確認] 節點編號：
[PENDING] Node #|[PENDING] Node #|[待確認] 節點編號：
acknowledged|acknowledged|已確認
Management Console|Management Console|管理控制台
Path-finding algorithm|Path-finding algorithm|路徑搜尋演算法
How the route is found|How the route is found|路徑如何產生
The lab models each enabled hexagon as a graph node. Shared sides become connections, so the route can move only between adjacent modules.|The lab models each enabled hexagon as a graph node. Shared sides become connections, so the route can move only between adjacent modules.|實驗室將每個啟用的六角模組視為圖論節點。共用邊會形成連線，因此路徑只能移動至相鄰模組。
Build the array|Build the array|建立陣列
Place modules on an axial hexagonal grid and merge matching sides.|Place modules on an axial hexagonal grid and merge matching sides.|在軸向六角網格上放置模組，並合併重合的邊。
Create the graph|Create the graph|建立圖形
Record each shared side as a two-way link between module IDs.|Record each shared side as a two-way link between module IDs.|將每條共用邊記錄為模組編號之間的雙向連線。
Search with backtracking|Search with backtracking|以回溯法搜尋
Maximize module coverage|Maximize module coverage|連接最多模組
Compare connected routes and choose one that visits the largest possible number of enabled modules, even when a full route is impossible.|Compare connected routes and choose one that visits the largest possible number of enabled modules, even when a full route is impossible.|比較可連接的路徑，即使無法連接全部模組，仍選取能走訪最多啟用模組的路徑。
Try an unvisited neighbour, undo a choice that reaches a dead end, and continue until every enabled module is included.|Try an unvisited neighbour, undo a choice that reaches a dead end, and continue until every enabled module is included.|嘗試尚未走訪的相鄰模組；若遇到死路便撤銷選擇，持續搜尋至所有啟用模組均納入路徑。
Prefer a loop|Prefer a loop|優先形成迴路
When routes cover the same number of modules, prefer a closed loop. Otherwise, show the longest open route.|When routes cover the same number of modules, prefer a closed loop. Otherwise, show the longest open route.|路徑涵蓋的模組數量相同時，優先選擇閉合迴路；否則顯示最長的開放路徑。
If the final module connects back to the start, display a closed route; otherwise, show the first complete open route.|If the final module connects back to the start, display a closed route; otherwise, show the first complete open route.|若最後一個模組可連回起點，便顯示閉合路徑；否則顯示第一條完整的開放路徑。
The route visits each enabled module once. Disabled modules are excluded from the search.|The route visits each enabled module once. Disabled modules are excluded from the search.|路徑會各走訪一次啟用模組；停用模組不會納入搜尋。
The route visits each selected module once, returning to the start only for a loop. Disabled modules are excluded from the search.|The route visits each selected module once, returning to the start only for a loop. Disabled modules are excluded from the search.|路徑會各走訪一次所選模組，僅在形成迴路時返回起點；停用模組不會納入搜尋。
Number of hexagons:|Number of hexagons:|六角模組數量：
Generate a honeycomb|Generate a honeycomb|產生蜂窩陣列
Find a stroke path|Find a stroke path|尋找一筆畫路徑
Honeycomb connection graph|Honeycomb connection graph|蜂窩連接圖
Click a module to enable or disable it. On the diagram, use the arrow keys to select a module, then Enter or Space to toggle it.|Click a module to enable or disable it. On the diagram, use the arrow keys to select a module, then Enter or Space to toggle it.|點擊模組以啟用或停用。在圖中使用方向鍵選取模組，再按 Enter 或空白鍵切換狀態。
no modules generated|no modules generated|尚未產生模組
module enabled|module enabled|模組已啟用
module disabled|module disabled|模組已停用
selected module|selected module|已選取模組
Number of unique connection paths:|Number of unique connection paths:|連接路徑數量：
Number of enabled hexagons:|Number of enabled hexagons:|啟用模組數量：
Path information:|Path information:|路徑資訊：
Not yet calculated|Not yet calculated|尚未計算
No hexagons enabled|No hexagons enabled|尚未啟用模組
Can draw connecting path|Can draw connecting path|可繪製連接路徑
Can't draw path|Can't draw path|無法繪製路徑
All enabled hexagons are connected|All enabled hexagons are connected|所有啟用模組已連接
A full stroke path is unavailable.|A full stroke path is unavailable.|無法以一筆畫連接所有啟用模組。
Maximum connected stroke path:|Maximum connected stroke path:|可連接最多模組的一筆畫路徑：
enabled modules.|enabled modules.|個啟用模組。
Module order:|Module order:|模組連接順序：
Enabled modules outside this path:|Enabled modules outside this path:|未納入此路徑的啟用模組：
No complete stroke path exists for the enabled modules. Try enabling a neighbouring module or changing the array.|No complete stroke path exists for the enabled modules. Try enabling a neighbouring module or changing the array.|啟用模組之間找不到完整的一筆畫路徑。請啟用相鄰模組或變更陣列配置後再試。
Please enable at least one hexagon first!|Please enable at least one hexagon first!|請先啟用至少一個六角模組！
Please enter number between 1 to 20!|Please enter number between 1 to 20!|請輸入 1 至 20 之間的數量！
Please enter a whole number from 1 to 20!|Please enter a whole number from 1 to 20!|請輸入 1 至 20 之間的整數！
Please generate honeycomb first!|Please generate honeycomb first!|請先產生蜂窩陣列！
Please enable at least one hexagon by clicking on it!|Please enable at least one hexagon by clicking on it!|請先選取並啟用至少一個六角模組！
無法找到一筆畫路徑！|No single-stroke path found!
ID:|ID:|編號：
[SYS]|[SYS]|[系統]
[ERR]|[ERR]|[錯誤]
Email|Email|電子郵件
To:|To:|收件人：
Subject:|Subject:|主旨：
`;

    (() => {
      const storageKey = 'hex_solar_language';
      const supported = ['en', 'zh-TW'];
      let saved;
      try { saved = localStorage.getItem(storageKey); } catch (_) { /* Storage may be disabled. */ }
      const requested = new URLSearchParams(location.search).get('lang');
      let language = supported.includes(requested) ? requested : supported.includes(saved) ? saved : 'zh-TW';
      const catalog = new Map(CONSOLE_TRANSLATIONS.split('\n').filter(Boolean).map(row => {
        const [source, en, zh = source] = row.split('|');
        return [source, { en, 'zh-TW': zh }];
      }));
      // Dynamic UI may already be rendered in English when its text node is created.
      // Accept English output as a source too, so switching back remains reversible.
      for (const entry of [...catalog.values()]) {
        if (/[A-Za-z]/.test(entry.en) && !catalog.has(entry.en)) catalog.set(entry.en, entry);
      }
      const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      // Match once, longest phrase first, so translated output is never translated again.
      const pattern = new RegExp([...catalog.keys()].sort((a, b) => b.length - a.length).map(source => {
        const phrase = source.split(/\s+/).map(escapeRegex).join('\\s+');
        const left = /^[A-Za-z]/.test(source) ? '(?<![A-Za-z0-9_@.-])' : '';
        const right = /[A-Za-z]$/.test(source) ? '(?![A-Za-z0-9_@.-])' : '';
        return left + phrase + right;
      }).join('|'), 'g');
      const normalizedCatalog = new Map([...catalog].map(([key, value]) => [key.replace(/\s+/g, ' '), value]));
      function translate(source, locale = language) {
        const target = supported.includes(locale) ? locale : language;
        return String(source).replace(pattern, match => normalizedCatalog.get(match.replace(/\s+/g, ' '))[target]);
      }
      function firmware(source, tab) {
        if (tab === 'guide') return language === 'zh-TW' ? source : `# ESP32 & ESP-NOW Wiring and Flashing Guide
1. Install ESP32 board support (version 2.0.x / 3.0.x) in Arduino IDE.
2. Connect the gateway ESP32 to your computer via USB, open esp32_base_station_gateway.ino and flash it.
3. Connect each floating solar module ESP32 via USB, set MODULE_ID to its module number and flash it.
4. Wiring:
   - 18V solar panel -> LM2596 buck regulator -> 12V output
   - Voltage sensing: 100kΩ / 10kΩ divider -> GPIO 34
   - 12V output switch: GPIO 26 -> N-MOSFET gate
5. Open this console and select “Connect ESP32 (USB Serial)” to monitor live data.`;
        // Only comments are localized. Firmware identifiers and packet bytes are code.
        return source.replace(/\/\/[^\r\n]*/g, comment => translate(comment));
      }

      // Remember source text independently of its rendered language. Never recreate the
      // page: event listeners, entered values, focus and hardware connections survive.
      const textRecords = new WeakMap();
      const attributeRecords = new WeakMap();
      const ignored = 'script, style, code, [data-no-i18n], .language-switch';
      function renderText(node) {
        if (!node.parentElement || node.parentElement.closest(ignored)) return;
        let record = textRecords.get(node);
        if (!record || node.data !== record.rendered) record = { source: node.data };
        record.rendered = node.parentElement.id === 'firmwareCodeView'
          ? firmware(record.source, currentFirmwareTab) : translate(record.source);
        if (node.data !== record.rendered) node.data = record.rendered;
        textRecords.set(node, record);
      }
      function renderAttributes(element) {
        if (element.closest(ignored)) return;
        let records = attributeRecords.get(element);
        if (!records) { records = {}; attributeRecords.set(element, records); }
        for (const attribute of ['title', 'placeholder', 'aria-label']) {
          if (!element.hasAttribute(attribute)) continue;
          const value = element.getAttribute(attribute);
          let record = records[attribute];
          if (!record || value !== record.rendered) record = { source: value };
          record.rendered = translate(record.source);
          if (value !== record.rendered) element.setAttribute(attribute, record.rendered);
          records[attribute] = record;
        }
      }
      function render(root) {
        if (root.nodeType === Node.TEXT_NODE) { renderText(root); return; }
        if (root.nodeType === Node.ELEMENT_NODE) renderAttributes(root);
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          if (walker.currentNode.nodeType === Node.TEXT_NODE) renderText(walker.currentNode);
          else renderAttributes(walker.currentNode);
        }
      }
      const observer = new MutationObserver(changes => {
        // Ignore our own writes by disconnecting while rendering; no feedback loop.
        observer.disconnect();
        for (const change of changes) {
          if (change.type === 'childList') change.addedNodes.forEach(render);
          else if (change.type === 'characterData') renderText(change.target);
          else renderAttributes(change.target);
        }
        observe();
      });
      function observe() {
        observer.observe(document.documentElement, {
          subtree: true, childList: true, characterData: true, attributes: true,
          attributeFilter: ['title', 'placeholder', 'aria-label']
        });
      }
      function refresh() {
        observer.disconnect();
        document.documentElement.lang = language;
        render(document.documentElement);
        document.querySelectorAll('[data-language-select]').forEach(select => {
          select.value = language;
          select.setAttribute('aria-label', translate('Language'));
        });
        document.querySelectorAll('[data-language-label]').forEach(label => { label.textContent = translate('Language'); });
        // Translate only untouched default settings, never user-entered values.
        document.querySelectorAll('[data-localized-default]').forEach(input => {
          const previous = input.dataset.localizedValue || input.defaultValue;
          const presets = [previous, input.defaultValue, ...supported.map(locale => translate(input.defaultValue, locale))];
          if (presets.includes(input.value)) {
            input.value = translate(input.defaultValue);
            input.dataset.localizedValue = input.value;
          }
        });
        if (typeof drawAll === 'function') drawAll();
        observe();
        window.dispatchEvent(new CustomEvent('solar-language-change', { detail: { language } }));
      }
      function setLanguage(value) {
        if (!supported.includes(value)) return;
        language = value;
        try { localStorage.setItem(storageKey, language); } catch (_) { /* Keep the current session usable. */ }
        // Keep an explicitly shared language URL consistent with subsequent switches.
        try {
          const url = new URL(location.href);
          if (url.searchParams.has('lang')) {
            url.searchParams.set('lang', language);
            history.replaceState(null, '', url);
          }
        } catch (_) { /* file:// may not allow history updates. */ }
        refresh();
      }
      window.consoleI18n = { translate, firmware, setLanguage, refresh, get language() { return language; } };
      document.querySelectorAll('[data-language-select]').forEach(select => {
        select.addEventListener('change', () => setLanguage(select.value));
      });
      refresh();
    })();
