import { useEffect, useRef, useState } from 'react';
import { ConversationProvider, useConversation } from '@elevenlabs/react';

// "Name:agent_id,Other name:agent_id2" -> [{ name, id }]; malformed entries are skipped.
const agents = String(import.meta.env.PUBLIC_ELEVENLABS_AGENTS ?? '')
	.split(',')
	.map((entry) => {
		const i = entry.lastIndexOf(':');
		return { name: entry.slice(0, i).trim(), id: entry.slice(i + 1).trim() };
	})
	.filter((a) => a.name && a.id);
// Fixed demo user identifier attached to every conversation.
const userId = 'user_k7x2m9qp4tz8-mt';

const pad = (n: number) => String(n).padStart(2, '0');

// mm:ss below one hour, hh:mm:ss from one hour on
function formatDuration(ms: number) {
	const total = Math.floor(ms / 1000);
	const h = Math.floor(total / 3600);
	const mmss = `${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`;
	return h > 0 ? `${pad(h)}:${mmss}` : mmss;
}

const BARS = 32;

// Canvas bar visualizer; getData returns byte frequency data (0-255) or null when idle (flat bars).
function Visualizer({ getData }: { getData: () => Uint8Array | null }) {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const getDataRef = useRef(getData);
	getDataRef.current = getData;

	useEffect(() => {
		const canvas = canvasRef.current!;
		const ctx = canvas.getContext('2d')!;
		const color = getComputedStyle(canvas).color;
		const levels = new Float32Array(BARS);
		let raf = 0;

		const draw = () => {
			const data = getDataRef.current();
			const { width, height } = canvas;
			const step = data ? Math.max(1, Math.floor(data.length / BARS)) : 0;
			const barWidth = width / BARS;
			ctx.clearRect(0, 0, width, height);
			ctx.fillStyle = color;
			for (let i = 0; i < BARS; i++) {
				const target = data ? (data[i * step] ?? 0) / 255 : 0;
				// Smooth falls so bars don't flicker; rises are instant.
				levels[i] = Math.max(target, levels[i] * 0.85);
				const h = Math.max(2, levels[i] * height);
				ctx.fillRect(i * barWidth + 1, (height - h) / 2, barWidth - 2, h);
			}
			raf = requestAnimationFrame(draw);
		};
		draw();
		return () => cancelAnimationFrame(raf);
	}, []);

	return <canvas ref={canvasRef} className="visualizer" width={320} height={64} aria-hidden="true" />;
}

function Conversation() {
	const conversation = useConversation();
	const { status } = conversation;
	const [starting, setStarting] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [elapsed, setElapsed] = useState(0);
	const [agentId, setAgentId] = useState(agents[0]?.id);

	const connected = status === 'connected';
	const busy = starting || status === 'connecting';

	// Timer runs while connected; computed from start time, so ticks never drift.
	useEffect(() => {
		if (!connected) return;
		const connectedAt = Date.now();
		setElapsed(0);
		const id = setInterval(() => setElapsed(Date.now() - connectedAt), 1000);
		return () => clearInterval(id);
	}, [connected]);

	async function start() {
		if (!agentId) {
			setError('Brak agentów w PUBLIC_ELEVENLABS_AGENTS w .env.');
			return;
		}
		setError(null);
		setStarting(true);
		try {
			// Permission check only; the SDK opens its own stream, so release this one.
			const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
			stream.getTracks().forEach((t) => t.stop());
			conversation.startSession({ agentId, userId });
		} catch {
			setError('Brak dostępu do mikrofonu.');
		} finally {
			setStarting(false);
		}
	}

	const statusText = connected
		? conversation.isSpeaking ? 'Agent mówi' : 'Agent słucha'
		: busy ? 'Łączenie…' : 'Rozłączono';
	const shownError = error ?? (status === 'error' ? conversation.message ?? 'Błąd połączenia.' : null);

	return (
		<section className="voice-agent">
			<label className="agents">
				Agent
				{/* Locked while a conversation is starting or running. */}
				<select
					value={agentId ?? ''}
					onChange={(e) => setAgentId(e.target.value)}
					disabled={busy || connected || agents.length === 0}
				>
					{agents.length === 0 && <option value="">Brak agentów – uzupełnij PUBLIC_ELEVENLABS_AGENTS w .env</option>}
					{agents.map((a) => (
						<option key={a.id} value={a.id}>
							{a.name}
						</option>
					))}
				</select>
			</label>
			<p className="timer" aria-label="Czas rozmowy">{formatDuration(elapsed)}</p>
			<Visualizer
				getData={() =>
					!connected
						? null
						: conversation.isSpeaking
							? conversation.getOutputByteFrequencyData()
							: conversation.getInputByteFrequencyData()
				}
			/>
			<p role="status">{statusText}</p>
			<button type="button" disabled={busy} onClick={connected ? conversation.endSession : start}>
				{connected ? 'Zakończ rozmowę' : 'Rozpocznij rozmowę'}
			</button>
			{shownError && <p role="alert" className="error">{shownError}</p>}
		</section>
	);
}

export default function VoiceAgent() {
	return (
		<ConversationProvider>
			<Conversation />
		</ConversationProvider>
	);
}
