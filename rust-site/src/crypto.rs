use aes_gcm::{Aes256Gcm, KeyInit, Nonce, aead::Aead};
use base64::{Engine, engine::general_purpose::STANDARD};
use serde_json::Value;
use unicode_normalization::UnicodeNormalization;
pub fn decrypt(payload: &Value, password: &str) -> Result<String, String> {
    if payload["alg"] != "AES-256-GCM" || payload["kdf"]["name"] != "PBKDF2-SHA256" {
        return Err("Unsupported encrypted post".into());
    }
    let bytes = |v: &Value| {
        STANDARD
            .decode(v.as_str().unwrap_or(""))
            .map_err(|_| "Invalid encrypted post".to_string())
    };
    let salt = bytes(&payload["kdf"]["salt"])?;
    let iv = bytes(&payload["iv"])?;
    let ciphertext = bytes(&payload["ciphertext"])?;
    if iv.len() != 12 {
        return Err("Invalid nonce".into());
    }
    let iterations = payload["kdf"]["iterations"]
        .as_u64()
        .filter(|n| *n > 0 && *n <= 10_000_000)
        .ok_or("Invalid key derivation parameters")? as u32;
    let normalized = password.nfkc().collect::<String>();
    let mut key = [0u8; 32];
    pbkdf2::pbkdf2_hmac::<sha2::Sha256>(normalized.as_bytes(), &salt, iterations, &mut key);
    let cipher = Aes256Gcm::new_from_slice(&key).map_err(|_| "Invalid key")?;
    key.fill(0);
    let plain = cipher
        .decrypt(Nonce::from_slice(&iv), ciphertext.as_ref())
        .map_err(|_| "Unable to unlock this post. Check the password and link.")?;
    String::from_utf8(plain).map_err(|_| "Invalid text".into())
}
#[cfg(not(target_arch = "wasm32"))]
pub fn encrypt(markdown: &str, password: &str) -> Result<Value, String> {
    let mut salt = [0u8; 16];
    let mut iv = [0u8; 12];
    getrandom::getrandom(&mut salt).map_err(|e| e.to_string())?;
    getrandom::getrandom(&mut iv).map_err(|e| e.to_string())?;
    let mut key = [0u8; 32];
    pbkdf2::pbkdf2_hmac::<sha2::Sha256>(
        password.nfkc().collect::<String>().as_bytes(),
        &salt,
        310_000,
        &mut key,
    );
    let cipher = Aes256Gcm::new_from_slice(&key).map_err(|_| "Invalid key")?;
    key.fill(0);
    let ciphertext = cipher
        .encrypt(Nonce::from_slice(&iv), markdown.as_bytes())
        .map_err(|_| "Encryption failed")?;
    Ok(
        serde_json::json!({"version":1,"alg":"AES-256-GCM","kdf":{"name":"PBKDF2-SHA256","salt":STANDARD.encode(salt),"iterations":310_000},"iv":STANDARD.encode(iv),"ciphertext":STANDARD.encode(ciphertext)}),
    )
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn authenticated_roundtrip_and_wrong_password() {
        let payload = encrypt("# A private fixture", "test password").unwrap();
        assert_eq!(
            decrypt(&payload, "test password").unwrap(),
            "# A private fixture"
        );
        assert!(decrypt(&payload, "wrong").is_err());
    }
}

#[cfg(test)]
mod compatibility {
    #[test]
    fn decrypts_existing_browser_format_and_normalizes_password() {
        let payload: serde_json::Value =
            serde_json::from_str(include_str!("../tests/webcrypto.json")).unwrap();
        assert_eq!(
            super::decrypt(&payload, "test Ａ").unwrap(),
            "# Compatibility fixture\n\nRust and browser agree."
        );
    }
}
