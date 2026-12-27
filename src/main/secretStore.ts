import { safeStorage } from 'electron'
import { existsSync, readFileSync, writeFileSync } from 'fs'
import { getSecretsPath } from './paths'

interface SecretPayload {
  aiApiKey?: string
  encrypted?: boolean
}

function readSecrets(): SecretPayload {
  const path = getSecretsPath()
  if (!existsSync(path)) return {}
  try {
    return JSON.parse(readFileSync(path, 'utf-8')) as SecretPayload
  } catch {
    return {}
  }
}

function writeSecrets(payload: SecretPayload): void {
  writeFileSync(getSecretsPath(), JSON.stringify(payload, null, 2), 'utf-8')
}

export function setAiApiKey(apiKey: string): { configured: boolean; encrypted: boolean } {
  const trimmed = apiKey.trim()
  if (!trimmed) {
    clearAiApiKey()
    return { configured: false, encrypted: false }
  }

  const canEncrypt = safeStorage.isEncryptionAvailable()
  if (canEncrypt) {
    const encrypted = safeStorage.encryptString(trimmed).toString('base64')
    writeSecrets({ aiApiKey: encrypted, encrypted: true })
    return { configured: true, encrypted: true }
  }

  // Fallback for environments without OS keyring encryption
  writeSecrets({ aiApiKey: Buffer.from(trimmed, 'utf-8').toString('base64'), encrypted: false })
  return { configured: true, encrypted: false }
}

export function getAiApiKey(): string | null {
  const data = readSecrets()
  if (!data.aiApiKey) return null
  try {
    const buf = Buffer.from(data.aiApiKey, 'base64')
    if (data.encrypted && safeStorage.isEncryptionAvailable()) {
      return safeStorage.decryptString(buf)
    }
    if (!data.encrypted) {
      return buf.toString('utf-8')
    }
    return null
  } catch {
    return null
  }
}

export function hasAiApiKey(): boolean {
  return Boolean(readSecrets().aiApiKey)
}

export function clearAiApiKey(): void {
  writeSecrets({})
}
