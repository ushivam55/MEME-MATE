import { ActiveWindowInfo, AppSettings, SendChatRequest, SendChatResponse } from '@shared/types'
import { getAiApiKey } from './secretStore'

const recentOfflineReplies: string[] = []

function pickFresh(pool: string[]): string {
  const candidates = pool.filter((r) => !recentOfflineReplies.includes(r))
  const list = candidates.length > 0 ? candidates : pool
  const chosen = list[Math.floor(Math.random() * list.length)]
  recentOfflineReplies.push(chosen)
  if (recentOfflineReplies.length > 8) recentOfflineReplies.shift()
  return chosen
}

function getIntensitySuffix(intensity: number): string {
  if (intensity <= 1) return ' (chill mode mein bol raha hoon)'
  if (intensity >= 5) return ' 💀'
  return ''
}

function generateOfflineReply(userMessage: string, settings: AppSettings): string {
  const msg = userMessage.toLowerCase()
  const mild = settings.savageIntensity <= 2
  const savage = settings.savageIntensity >= 4

  if (/\b(bored|bore|boring|timepass)\b/.test(msg)) {
    return pickFresh(
      mild
        ? [
            'Bore ho raha hai? Chalo ek chhota task khatam karte hain ya 5 min chai break le le.',
            'Kabhi kabhi break lena theek hai bhai, bas reels ki duniya mein gayab mat hona.'
          ]
        : [
            'Bro, tera productivity graph toh ECG se bhi zyada unstable hai. 💀',
            'Bore ho raha hai? Resume update kar le, usse zyada thrilling horror story nahi milegi.',
            'Padhai/coding kar le bhai, boredom khud bhag jayega. Ya phir darr jayega.'
          ]
    )
  }

  if (/\b(completed|finished|done|khatam|submitted|assignment|shipped|solved)\b/.test(msg)) {
    return pickFresh([
      'WAIT. Kaam bhi karta hai tu? Proud of you bhai. 🔥',
      'Kya baat hai sher! Screenshot leke mummy ko bhej de aaj toh.',
      'Bhai ne kar dikhaya! Ab celebrate kar... 2 minute, phir agla task.'
    ])
  }

  if (/\b(sleep|so raha|sone|neend|good night|gn)\b/.test(msg)) {
    return pickFresh(
      mild
        ? ['Good night bhai! Kal fresh mind se shuru karna.', 'Rest zaroori hai, alarm lagake so ja.']
        : [
            'Kal se pakka productive banega? Ye dialogue pehle bhi suna hai.',
            'So ja bhai, sapno mein toh deadline khatam ho hi jayegi.',
            'Good night! 6 baje uthne ka alarm lagana mat bhoolna... 5 baar snooze karne ke liye.'
          ]
    )
  }

  if (/\b(error|bug|crash|exception|failed|debug|code|vscode|typescript|build)\b/.test(msg)) {
    return pickFresh(
      mild
        ? [
            'Tension mat le bhai, console log check kar aur step by step trace kar. Ho jayega!',
            'Ek chai break leke wapas dekh, bug hamesha chhoti line pe chhupa hota hai.'
          ]
        : [
            'Emotional Damage! Code chhod, pehle check kar semicolon kaha gayab hua.',
            'Bhai tera bug itna loyal hai, chhod ke jaane ka naam hi nahi le raha.',
            'Stack Overflow pe copy-paste karne se pehle error message padh toh le ek baar!'
          ]
    )
  }

  if (/\b(exam|college|attendance|placement|viva|lecture|study|padhai)\b/.test(msg)) {
    return pickFresh([
      'Attendance 75% ke upar hai ya bhagwan bharose chal raha hai?',
      'Assignment deadline raat 11:59 hai na? 11:50 pe shuru karne wala hai pakka.',
      'Padhai kar le bhai, "ek raat pehle" wali ninja technique har baar kaam nahi aati.'
    ])
  }

  if (/\b(youtube|insta|instagram|reels|netflix|spotify|break|chill)\b/.test(msg)) {
    return pickFresh([
      'Bas "5 minute" bolke 2 ghante gayab hone wala classic move hai na ye?',
      'Kuch toh gadbad hai... break ke naam pe poori series khatam karne ka plan hai kya?',
      'Enjoy kar bhai, par deadline tera intezaar nahi kar rahi.'
    ])
  }

  if (/\b(roast|bully|insult|beizzati)\b/.test(msg)) {
    return pickFresh(
      savage
        ? [
            'Tera focus itna weak hai ki Wi-Fi signal bhi tere se zyada stable lagta hai. 💀',
            'Tu multitasking nahi karta bhai, tu ek saath 4 kaam delay karta hai.',
            'Agar procrastination Olympic sport hota, gold medal tere naam tha.'
          ]
        : [
            'Bhai tu mast banda hai, bas "kal se pakka" bolna thoda kam kar de.',
            'Roast kya karun, tera pending task list hi kaafi savage hai.'
          ]
    )
  }

  if (/\b(hi|hello|hey|yo|namaste|sup|kya haal)\b/.test(msg)) {
    return pickFresh([
      'Arey bhai aa gaya! Bata aaj kaunsa kaam delay karne ka plan hai?',
      'Namaste boss! Kaam chal raha hai ya sirf desktop ghoom rahe ho?',
      'Bol bhai, kya scene hai? Ready for some desi reality check?'
    ])
  }

  if (/\b(sad|tired|stress|exhausted|thak|demotivated)\b/.test(msg)) {
    return pickFresh([
      'Arey chill maar bhai. Paani pi, thoda saans le. Ek chhota win bhi kaafi hota hai.',
      'Thak gaya hai toh 10 min bina screen ke rest le. Roast baad mein karunga, promise.'
    ])
  }

  return pickFresh([
    `Samajh gaya bhai... waise sach bata, isse zyada zaroori kaam pending hai na?${getIntensitySuffix(settings.savageIntensity)}`,
    'Hey maa mataji! Ye sunke mera CPU bhi ek second ke liye hang ho gaya.',
    'Aayein?! Ek baar phir soch le, pakka yahi plan hai?',
    'Interesting take bhai. Ab ek kaam kar, 25 minute timer laga aur ek task phod de.'
  ])
}

export async function generateChatResponse(
  req: SendChatRequest,
  settings: AppSettings,
  activeWindow: ActiveWindowInfo | null
): Promise<SendChatResponse> {
  const cleanMessage = req.message.trim().slice(0, 1000)
  if (!cleanMessage) {
    return { reply: 'Kuch bol toh sahi bhai, silent treatment mat de.', source: 'offline' }
  }

  if (settings.aiProvider !== 'openai_compatible') {
    return {
      reply: generateOfflineReply(cleanMessage, settings),
      source: 'offline'
    }
  }

  const apiKey = getAiApiKey()
  if (!apiKey) {
    return {
      reply: generateOfflineReply(cleanMessage, settings),
      source: 'offline',
      warning: 'No API key configured — using offline Hinglish personality.'
    }
  }

  const baseUrl = settings.aiBaseUrl.trim().replace(/\/+$/, '')
  if (!/^https?:\/\//i.test(baseUrl)) {
    return {
      reply: generateOfflineReply(cleanMessage, settings),
      source: 'offline',
      warning: 'Invalid AI Base URL — using offline mode.'
    }
  }

  const contextNote =
    settings.aiShareDesktopContext && activeWindow
      ? `\nUser explicitly allowed context sharing: current mode="${settings.currentMode}", active app="${activeWindow.processName}".`
      : '\nDo NOT assume anything about the user’s open apps or private screen.'

  const systemPrompt = [
    'You are MEME.MATE, a witty, sarcastic, funny Indian desktop companion who speaks natural Hinglish.',
    `Savage intensity level: ${settings.savageIntensity}/5 (1 = gentle friendly teasing, 5 = sharp desi meme roast, never hateful or abusive).`,
    'Keep replies short (1-2 punchy sentences), fresh, avoid repeating jokes, and stay in character.',
    'No slurs, no harassment, keep it playful like a funny Indian friend.',
    contextNote
  ].join('\n')

  const messages = [
    { role: 'system', content: systemPrompt },
    ...req.history.slice(-8).map((m) => ({ role: m.role, content: m.content.slice(0, 500) })),
    { role: 'user', content: cleanMessage }
  ]

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 12000)

  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: settings.aiModel || 'gpt-4o-mini',
        messages,
        max_tokens: 120,
        temperature: 0.9
      }),
      signal: controller.signal
    })

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`)
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>
    }
    const text = data.choices?.[0]?.message?.content?.trim()
    if (!text) throw new Error('Empty response')

    return { reply: text, source: 'ai' }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Request failed'
    return {
      reply: generateOfflineReply(cleanMessage, settings),
      source: 'offline',
      warning: `Live AI unavailable (${message}) — switched to offline Hinglish mode.`
    }
  } finally {
    clearTimeout(timeout)
  }
}
