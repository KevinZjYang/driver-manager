use serde::{Deserialize, Serialize};
use std::process::Command;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct DriverInfo {
    pub id: String,
    pub name: String,
    pub description: String,
    pub status: String,
    pub manufacturer: String,
    pub date: String,
    pub version: String,
}

// 列出所有蓝牙相关驱动
#[tauri::command]
fn list_bluetooth_drivers() -> Result<Vec<DriverInfo>, String> {
    // 使用 PowerShell 获取所有已安装的驱动设备，设置 UTF-8 编码
    let ps_script = r#"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Get-PnpDevice | Select-Object InstanceId, FriendlyName, Description, Status, Manufacturer | ConvertTo-Json -Compress
"#;

    let output = Command::new("powershell")
        .args(["-NoProfile", "-ExecutionPolicy=Bypass", "-Command", ps_script])
        .output()
        .map_err(|e| format!("执行 PowerShell 失败: {}", e))?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        return Err(format!("获取设备列表失败: {}", stderr));
    }

    let stdout = String::from_utf8_lossy(&output.stdout);

    // 解析 JSON 输出
    let devices: serde_json::Value = match serde_json::from_str(&stdout) {
        Ok(v) => v,
        Err(e) => {
            return Err(format!("解析 JSON 失败: {}，原始输出: {}", e, stdout));
        }
    };

    let mut drivers: Vec<DriverInfo> = Vec::new();

    // 判断是数组还是单个对象
    let device_array = if devices.is_array() {
        devices.as_array().unwrap().clone()
    } else if devices.is_object() {
        vec![devices]
    } else {
        return Ok(Vec::new());
    };

    for device in device_array {
        let instance_id = device.get("InstanceId").and_then(|v| v.as_str()).unwrap_or("");
        let friendly_name = device.get("FriendlyName").and_then(|v| v.as_str()).unwrap_or("");
        let description = device.get("Description").and_then(|v| v.as_str()).unwrap_or("");
        let status = device.get("Status").and_then(|v| v.as_str()).unwrap_or("");
        let manufacturer = device.get("Manufacturer").and_then(|v| v.as_str()).unwrap_or("");

        // 生成唯一 ID
        let id = instance_id.replace("\\", "_").replace("/", "_");

        drivers.push(DriverInfo {
            id,
            name: friendly_name.to_string(),
            description: description.to_string(),
            status: status.to_string(),
            manufacturer: manufacturer.to_string(),
            date: String::new(),
            version: String::new(),
        });
    }

    // 按名称排序
    drivers.sort_by(|a, b| a.name.cmp(&b.name));

    Ok(drivers)
}

// 使用 PowerShell 获取更详细的蓝牙驱动信息
#[tauri::command]
fn get_detailed_drivers() -> Result<Vec<DriverInfo>, String> {
    let ps_script = r#"
Get-WmiObject Win32_PnPSignedDriver | Where-Object { $_.DeviceID -like "*bluetooth*" -or $_.DeviceID -like "*BTH*" } | Select-Object DeviceID, DriverVersion, DriverDate, Manufacturer, Description | ConvertTo-Json
"#;

    let output = Command::new("powershell")
        .args(["-NoProfile", "-Command", ps_script])
        .output()
        .map_err(|e| format!("执行 PowerShell 失败: {}", e))?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        return Err(format!("获取驱动信息失败: {}", stderr));
    }

    let stdout = String::from_utf8_lossy(&output.stdout);

    // 解析 JSON 输出
    let drivers: Vec<DriverInfo> = serde_json::from_str(&stdout)
        .unwrap_or_else(|_| Vec::new());

    Ok(drivers)
}

// 卸载指定的驱动
#[tauri::command]
fn uninstall_driver(driver_id: String) -> Result<String, String> {
    // 首先尝试使用 pnputil 卸载驱动
    // 从 instance ID 提取硬件 ID
    let hardware_id = driver_id.replace("_", "\\");

    // 使用 pnputil 命令行工具卸载
    let output = Command::new("pnputil")
        .args(["/remove-device", &hardware_id])
        .output()
        .map_err(|e| format!("执行命令失败: {}", e))?;

    let stdout = String::from_utf8_lossy(&output.stdout);

    if output.status.success() && !stdout.contains("No instances") {
        return Ok(format!("驱动卸载成功: {}", stdout));
    }

    // 如果 pnputil 失败，尝试使用 PowerShell Remove-PnpDevice
    let ps_script = format!(r#"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$instanceId = '{}'
try {{
    # 先尝试禁用设备
    Disable-PnpDevice -InstanceId $instanceId -Confirm:$false -ErrorAction SilentlyContinue
    # 然后卸载设备
    Remove-PnpDevice -InstanceId $instanceId -Confirm:$false -ErrorAction Stop
    Write-Output "设备卸载成功"
}} catch {{
    Write-Error $_.Exception.Message
}}
"#, driver_id.replace("'", "''"));

    let output = Command::new("powershell")
        .args(["-NoProfile", "-ExecutionPolicy=Bypass", "-Command", &ps_script])
        .output()
        .map_err(|e| format!("执行命令失败: {}", e))?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        return Err(format!("卸载驱动失败: {}", stderr));
    }

    let stdout = String::from_utf8_lossy(&output.stdout);
    Ok(format!("卸载成功: {}", stdout))
}

// 列出所有 PnP 设备（包含蓝牙）
#[tauri::command]
fn list_pnp_devices() -> Result<String, String> {
    let output = Command::new("powershell")
        .args([
            "-NoProfile",
            "-Command",
            "Get-PnPDevice | Where-Object { $_.FriendlyName -like '*bluetooth*' -or $_.FriendlyName -like '*蓝牙*' } | Select-Object Name, Status, InstanceId | Format-Table -AutoSize | Out-String",
        ])
        .output()
        .map_err(|e| format!("执行命令失败: {}", e))?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        return Err(format!("获取设备列表失败: {}", stderr));
    }

    let stdout = String::from_utf8_lossy(&output.stdout).to_string();
    Ok(stdout)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    // 初始化日志
    env_logger::init();

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_shell::init())
        .invoke_handler(tauri::generate_handler![
            list_bluetooth_drivers,
            get_detailed_drivers,
            uninstall_driver,
            list_pnp_devices
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
