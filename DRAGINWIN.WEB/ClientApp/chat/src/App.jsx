import { useEffect, useLayoutEffect, useRef, useState, useCallback } from 'react'
import * as signalR from '@microsoft/signalr'
import './App.css'

const AVATAR_COLORS = ['#2EFFAB', '#FF2EE3', '#2c0b85', '#bb7b1c', '#26e430', '#26e4da', '#801e46', '#dd0e61']
const MAX_MESSAGE_LENGTH = 200
const EMOJIS = ['😀', '😂', '😍', '😎', '🤔', '😢', '😡', '👍', '👎', '🎉', '🔥', '❤️', '💯', '🙌', '👏', '😮']

// Always explicit about which tab - without one, the modal stays on
// whichever tab was left active by an unrelated previous open, which
// isn't predictable. These prompts are "please log in to continue", so
// Enter is the right default here (not Join).
function openLoginModal(tab = 'enter') {
  if (typeof window.loginModalShow === 'function') {
    window.loginModalShow(tab)
    return
  }
  const $ = window.jQuery
  if ($) $('#loginModal').modal('show')
}

function avatarUrl(userId) {
  return `${window.location.origin}/img/ProfileImage/${userId}.jpg?${Date.now()}`
}

export default function App({ room = 0 }) {
  const [messages, setMessages] = useState([])
  const [loggedIn, setLoggedIn] = useState(false)
  // A profile's room is invite-only for posting (the owner shares their link); the home chat is open.
  const [canPost, setCanPost] = useState(true)
  const [text, setText] = useState('')
  const [showEmoji, setShowEmoji] = useState(false)
  const listRef = useRef(null)
  const connectionRef = useRef(null)
  const inputRef = useRef(null)
  // Briefly true after a message is actually sent - drives the paper-plane
  // "fly away and back" animation on the Send button.
  const [flying, setFlying] = useState(false)
  const flyTimer = useRef(null)

  const scrollToBottom = useCallback(() => {
    const el = listRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [])

  // Nico: "sometimes loads at last message, sometimes at first" - plain
  // useEffect runs after the browser has already painted, leaving a real
  // (if usually brief) window where the list is visible at scrollTop:0
  // before this fires. useLayoutEffect runs synchronously right after the
  // DOM update but before paint, so the jump to bottom is never visible.
  // The extra requestAnimationFrame call covers any late reflow (e.g. a
  // web font finishing its swap) that could still nudge scrollHeight
  // after this first pass.
  useLayoutEffect(() => {
    scrollToBottom()
    const raf = requestAnimationFrame(scrollToBottom)
    return () => cancelAnimationFrame(raf)
  }, [messages, scrollToBottom])

  // Phone first load stopped ~26px short of the bottom: the panel finishes
  // sizing (swipe-screen layout, fonts) after the scroll above already ran,
  // and nothing re-snapped. Follow the bottom whenever the list is resized,
  // unless the user has deliberately scrolled up to read older messages.
  const stickRef = useRef(true)
  const onListScroll = useCallback(() => {
    const el = listRef.current
    if (el) stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40
  }, [])
  // Observe the messages as well as the list box: late-loading avatars and
  // font swaps grow the content (scrollHeight) without resizing the box.
  useEffect(() => {
    const el = listRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => { if (stickRef.current) scrollToBottom() })
    ro.observe(el)
    for (const child of el.children) ro.observe(child)
    return () => ro.disconnect()
  }, [messages, scrollToBottom])

  // A SignalR connection's identity is resolved once, server-side, at its
  // original handshake - it won't notice a login that happens later on the
  // same browser without this connection being torn down and reopened. A
  // normal login already reloads the page (which does that), but a tab
  // left open from an earlier session and switched back to later would
  // stay stale otherwise. Rebuilding the connection (and re-fetching
  // loggedIn/messages) on mount and every time the tab regains focus
  // closes that gap without needing to touch session internals server-side.
  useEffect(() => {
    let cancelled = false

    function connect() {
      fetch(room ? `/Profile/RoomChat?roomUserId=${room}` : '/Home/GetAllChatSubmit')
        .then((r) => r.json())
        .then((data) => {
          if (cancelled) return
          setMessages(data.messages || [])
          setLoggedIn(!!data.loggedIn)
          setCanPost(room ? !!data.canPost : true)
        })
        .catch(() => {})

      if (connectionRef.current) {
        connectionRef.current.stop()
      }
      const connection = new signalR.HubConnectionBuilder().withUrl('/chatHub').build()
      connectionRef.current = connection

      if (room) {
        // a profile's own room: only that room's live messages (the hub's JoinRoom group)
        connection.on('ReceiveRoomMessage', (roomId, msgUserId, userName, message) => {
          if (Number(roomId) !== room) return
          setMessages((prev) => [...prev, { chatId: `live-${Date.now()}-${Math.random()}`, userId: Number(msgUserId), userName, message }])
        })
      } else {
        connection.on('ReceiveMessage', (msgUserId, userName, message) => {
          setMessages((prev) => [...prev, { chatId: `live-${Date.now()}`, userId: Number(msgUserId), userName, message }])
        })
      }

      connection
        .start()
        .then(() => (room && !cancelled ? connection.invoke('JoinRoom', room) : null))
        .catch((err) => console.error(err))
    }

    function handleVisibilityChange() {
      if (document.visibilityState === 'visible') {
        connect()
      }
    }

    connect()
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      connectionRef.current?.stop()
    }
  }, [room])

  function sendMessage() {
    if (!loggedIn) {
      openLoginModal()
      return
    }
    const trimmed = text.trim()
    if (!trimmed || !connectionRef.current || !canPost) return
    const sent = room ? connectionRef.current.invoke('SendRoomMessage', room, trimmed) : connectionRef.current.invoke('SendMessage', trimmed)
    sent.catch((err) => console.error(err))
    setText('')
    setFlying(true)
    clearTimeout(flyTimer.current)
    flyTimer.current = setTimeout(() => setFlying(false), 650)
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter') sendMessage()
  }

  // Inserts at the caret instead of always appending to the end, so
  // picking an emoji or an @mention mid-sentence lands where expected.
  function insertAtCursor(snippet) {
    const el = inputRef.current
    const start = el?.selectionStart ?? text.length
    const end = el?.selectionEnd ?? text.length
    const next = (text.slice(0, start) + snippet + text.slice(end)).slice(0, MAX_MESSAGE_LENGTH)
    setText(next)
    requestAnimationFrame(() => {
      if (!el) return
      el.focus()
      const pos = Math.min(start + snippet.length, next.length)
      el.setSelectionRange(pos, pos)
    })
  }

  function handleMentionClick(userName) {
    if (!loggedIn) {
      openLoginModal()
      return
    }
    insertAtCursor(`@${userName} `)
  }

  function handleEmojiClick(emoji) {
    insertAtCursor(emoji)
    setShowEmoji(false)
  }

  return (
    <div className="comments" id="allchat" style={{ marginTop: 6 }}>
      <ul className="scroll" id="newmessage" ref={listRef} onScroll={onListScroll}>
        {messages.map((m) => (
          <li key={m.chatId} className={room !== 0 && m.userId === room ? 'chat-msg-owner' : undefined}>
            <a href={`/Profile/${encodeURIComponent(m.userName)}`} target="_blank" rel="noreferrer" title={`Open ${m.userName}'s channel`}>
              <img
                style={{ height: 30, width: 30, objectFit: 'contain' }}
                src={avatarUrl(m.userId)}
                alt=""
                onError={(e) => { e.target.onerror = null; e.target.src = '/img/logo/logo.png' }}
              />
            </a>
            <p style={{ margin: 0, padding: 0, fontSize: 12 }}>
              {room !== 0 && m.userId === room && (
                // the owner of this profile's room is talking
                <i className="fas fa-crown chat-owner-badge" title="Channel owner" aria-label="Channel owner" />
              )}
              <span
                className="badge chat-username"
                style={{ fontSize: 13, color: AVATAR_COLORS[m.userId % AVATAR_COLORS.length] }}
                onClick={() => handleMentionClick(m.userName)}
                title={`Reply to ${m.userName}`}
              >
                {m.userName}
              </span>
              {m.message}
            </p>
          </li>
        ))}
      </ul>
      <div className="massege-area" style={{ paddingBottom: 3, marginTop: 4 }}>
        <span className="typing-flag">(slow mode is on)</span>
        <button
          type="button"
          className="emoji-btn"
          onClick={() => setShowEmoji((s) => !s)}
          title="Insert emoji"
          aria-label="Insert emoji"
          aria-expanded={showEmoji}
        >
          <i className="fas fa-smile" aria-hidden="true" />
        </button>
        <div className="massege-input-wrap">
          <input
            ref={inputRef}
            type="text"
            placeholder={loggedIn && !canPost ? 'Only invited people can chat here' : 'Say something'}
            disabled={loggedIn && !canPost}
            className="massege-input chat-input-with-emoji"
            value={text}
            maxLength={MAX_MESSAGE_LENGTH}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <span className="chat-char-count">{text.length}/{MAX_MESSAGE_LENGTH}</span>
        </div>
        <button
          className={`send-btn${text.trim() ? ' send-btn-ready' : ''}${flying ? ' send-btn-fly' : ''}`}
          type="button"
          onClick={sendMessage}
          title="Send"
          aria-label="Send"
        >
          <i className="fas fa-paper-plane" aria-hidden="true" />
        </button>
        {showEmoji && (
          <div className="emoji-picker">
            {EMOJIS.map((e) => (
              <button key={e} type="button" onClick={() => handleEmojiClick(e)}>{e}</button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
