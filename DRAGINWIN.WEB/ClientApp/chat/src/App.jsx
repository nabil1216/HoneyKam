import { useEffect, useRef, useState, useCallback } from 'react'
import * as signalR from '@microsoft/signalr'

const AVATAR_COLORS = ['#2EFFAB', '#FF2EE3', '#2c0b85', '#bb7b1c', '#26e430', '#26e4da', '#801e46', '#dd0e61']

function openLoginModal() {
  if (typeof window.loginModalShow === 'function') {
    window.loginModalShow()
    return
  }
  const $ = window.jQuery
  if ($) $('#loginModal').modal('show')
}

function avatarUrl(userId) {
  return `${window.location.origin}/img/ProfileImage/${userId}.jpg?${Date.now()}`
}

export default function App() {
  const [messages, setMessages] = useState([])
  const [loggedIn, setLoggedIn] = useState(false)
  const [userId, setUserId] = useState(null)
  const [text, setText] = useState('')
  const listRef = useRef(null)
  const connectionRef = useRef(null)

  const scrollToBottom = useCallback(() => {
    const el = listRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [])

  useEffect(() => {
    fetch('/Home/GetAllChatSubmit')
      .then((r) => r.json())
      .then((data) => {
        setMessages(data.messages || [])
        setLoggedIn(!!data.loggedIn)
        setUserId(data.userId ?? null)
        // The page's chatBoxResize()/gameCardResize() (Index.cshtml) only ever
        // ran on window resize, never on initial load, so the message list
        // never got a height constraint and couldn't scroll internally - the
        // whole page just grew instead. Firing a resize event once after we've
        // rendered triggers that existing sizing logic at the right time.
        requestAnimationFrame(() => window.dispatchEvent(new Event('resize')))
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages, scrollToBottom])

  useEffect(() => {
    const connection = new signalR.HubConnectionBuilder().withUrl('/chatHub').build()
    connectionRef.current = connection

    connection.on('ReceiveMessage', (msgUserId, userName, message) => {
      setMessages((prev) => [...prev, { chatId: `live-${Date.now()}`, userId: Number(msgUserId), userName, message }])
    })

    connection.start().catch((err) => console.error(err))

    return () => {
      connection.stop()
    }
  }, [])

  function sendMessage() {
    if (!loggedIn) {
      openLoginModal()
      return
    }
    const trimmed = text.trim()
    if (!trimmed || !connectionRef.current) return
    connectionRef.current.invoke('SendMessage', String(userId), trimmed).catch((err) => console.error(err))
    setText('')
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter') sendMessage()
  }

  return (
    <div className="comments" id="allchat" style={{ marginTop: 15 }}>
      <ul className="scroll" id="newmessage" ref={listRef}>
        {messages.map((m) => (
          <li key={m.chatId}>
            <a href={`/Profile/${encodeURIComponent(m.userName)}`}>
              <img style={{ height: 30, width: 30, objectFit: 'contain' }} src={avatarUrl(m.userId)} alt="" />
            </a>
            <p style={{ margin: 0, padding: 0, fontSize: 12 }}>
              <span className="badge" style={{ fontSize: 13, color: AVATAR_COLORS[m.userId % AVATAR_COLORS.length] }}>
                {m.userName}
              </span>
              {m.message}
            </p>
          </li>
        ))}
      </ul>
      <div className="massege-area" style={{ paddingBottom: 7, marginTop: 7 }}>
        <input
          type="text"
          placeholder="Enter message"
          className="massege-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <button className="send-btn" type="button" onClick={sendMessage}>
          Send
        </button>
      </div>
    </div>
  )
}
