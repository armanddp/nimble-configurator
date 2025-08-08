import { useMemo, useState } from 'react'

type CamerasEntry = {
  id: string
  rid: string
  ip: string
  port: number
  protocol: 'srt'
  receive_mode: 'listen'
}

type StreamEntry = {
  id: string
  video: { cam: string; pid: number }
  audio: { cam: string; pid: number }
  app: string
  stream: string
}

type UdpSenderEntry = {
  id: string
  rid: string
  ip: string
  protocol: 'srt'
  port: number
  ttl: number
  send_mode: 'listen'
  parameters: { name: string; value: string }[]
  src: { app: string; stream: string; pmt_pid: number; v_pid: number; a_pid: number }[]
}

function pad(num: number, size: number) {
  const s = String(num)
  return s.length >= size ? s : '0'.repeat(size - s.length) + s
}

function generateId(seed: string) {
  // Deterministic simple id for the UI preview (not production unique IDs)
  return btoa(seed).replace(/=/g, '').slice(0, 24)
}

export default function App() {
  const [appName, setAppName] = useState('alive')
  const [srtInStart, setSrtInStart] = useState(5001)
  const [count, setCount] = useState(10)
  const [srtOutStart, setSrtOutStart] = useState(6001)
  const [streamPrefix, setStreamPrefix] = useState('cam')
  const [streamDigits, setStreamDigits] = useState(3)
  const [listenIp, setListenIp] = useState('0.0.0.0')
  const [pidPmt, setPidPmt] = useState(7166)
  const [pidV, setPidV] = useState(256)
  const [pidA, setPidA] = useState(257)

  const streamName = (index: number) => `${streamPrefix}${pad(index, streamDigits)}`

  const { cameras, streams, udpSenders } = useMemo(() => {
    const cams: CamerasEntry[] = []
    const strs: StreamEntry[] = []
    const udps: UdpSenderEntry[] = []
    for (let i = 0; i < count; i++) {
      const srtInPort = srtInStart + i
      const srtOutPort = srtOutStart + i
      const camId = generateId(`cam-${srtInPort}`)
      const stream = streamName(i + 1)

      cams.push({
        id: camId,
        rid: camId,
        ip: listenIp,
        port: srtInPort,
        protocol: 'srt',
        receive_mode: 'listen',
      })

      strs.push({
        id: generateId(`stream-${stream}`),
        video: { cam: camId, pid: 0 },
        audio: { cam: camId, pid: 0 },
        app: appName,
        stream,
      })

      udps.push({
        id: generateId(`udp-${srtOutPort}`),
        rid: generateId(`udp-${srtOutPort}-rid`),
        ip: listenIp,
        protocol: 'srt',
        port: srtOutPort,
        ttl: 1,
        send_mode: 'listen',
        parameters: [{ name: 'maxbw', value: '0' }],
        src: [{ app: appName, stream, pmt_pid: pidPmt, v_pid: pidV, a_pid: pidA }],
      })
    }
    return { cameras: cams, streams: strs, udpSenders: udps }
  }, [appName, count, listenIp, pidA, pidPmt, pidV, srtInStart, srtOutStart, streamDigits, streamPrefix])

  const fullConfig = useMemo(() => {
    return {
      Cameras: cameras,
      Streams: streams,
      UDPSenderSettings: { settings: udpSenders },
    }
  }, [cameras, streams, udpSenders])

  function copy(text: string) {
    navigator.clipboard.writeText(text)
  }

  function download(filename: string, text: string) {
    const blob = new Blob([text], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="container">
      <h1>Configurator</h1>

      <div className="card">
        <h2>Inputs</h2>
        <div className="row-3">
          <div>
            <label>SRT input start port</label>
            <input type="number" value={srtInStart} onChange={e => setSrtInStart(parseInt(e.target.value || '0'))} />
          </div>
          <div>
            <label>Count</label>
            <input type="number" value={count} onChange={e => setCount(Math.max(1, parseInt(e.target.value || '1')))} />
          </div>
          <div>
            <label>Listen IP</label>
            <input value={listenIp} onChange={e => setListenIp(e.target.value)} />
          </div>
        </div>
      </div>

      <div className="card">
        <h2>Streams</h2>
        <div className="row-3">
          <div>
            <label>App name</label>
            <input value={appName} onChange={e => setAppName(e.target.value)} />
          </div>
          <div>
            <label>Stream prefix</label>
            <input value={streamPrefix} onChange={e => setStreamPrefix(e.target.value)} />
          </div>
          <div>
            <label>Digits</label>
            <input type="number" value={streamDigits} onChange={e => setStreamDigits(Math.max(1, parseInt(e.target.value || '1')))} />
          </div>
        </div>
      </div>

      <div className="card">
        <h2>Outputs</h2>
        <div className="row-3">
          <div>
            <label>SRT output start port</label>
            <input type="number" value={srtOutStart} onChange={e => setSrtOutStart(parseInt(e.target.value || '0'))} />
          </div>
          <div>
            <label>PMT PID</label>
            <input type="number" value={pidPmt} onChange={e => setPidPmt(parseInt(e.target.value || '0'))} />
          </div>
          <div>
            <label>Video PID</label>
            <input type="number" value={pidV} onChange={e => setPidV(parseInt(e.target.value || '0'))} />
          </div>
          <div>
            <label>Audio PID</label>
            <input type="number" value={pidA} onChange={e => setPidA(parseInt(e.target.value || '0'))} />
          </div>
        </div>
        <p className="muted">Convention: input 5001 → stream cam001 → output 6001; increments by 1.</p>
      </div>

      <div className="card">
        <h2>Generated JSON</h2>
        <div className="btns" style={{ marginBottom: 8 }}>
          <button className="secondary" onClick={() => copy(JSON.stringify(cameras, null, 2))}>Copy Cameras</button>
          <button className="secondary" onClick={() => copy(JSON.stringify(streams, null, 2))}>Copy Streams</button>
          <button className="secondary" onClick={() => copy(JSON.stringify({ settings: udpSenders }, null, 2))}>Copy UDPSenderSettings</button>
          <button onClick={() => download('nimble-config.json', JSON.stringify(fullConfig, null, 2))}>Download full config</button>
        </div>
        <textarea readOnly value={JSON.stringify(fullConfig, null, 2)} />
      </div>

    </div>
  )
}


