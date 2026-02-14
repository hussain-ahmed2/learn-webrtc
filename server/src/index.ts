import { createServer } from "http";
import express from "express";
import { Server } from "socket.io";

const app = express();
const server = createServer(app);
const io = new Server(server, { cors: { origin: "http://localhost:3000" } });

const emailToSocket = new Map<string, string>();
const socketToEmail = new Map<string, string>();

app.use(express.json());

io.on("connection", (socket) => {
	console.log("a user connected", socket.id);

	socket.on("join-room", (data: { roomId: string; email: string; peerId: string }) => {
		emailToSocket.set(data.email, socket.id);
		socketToEmail.set(socket.id, data.email);
		console.log("user joined with", data.email, "and peerId", data.peerId);

		socket.join(data.roomId);
		socket.emit("joined-room", { roomId: data.roomId });
		socket.broadcast.to(data.roomId).emit("user-joined", { email: data.email, peerId: data.peerId });
	});

	socket.on("call-user", (data: { email: string; offer: RTCSessionDescriptionInit }) => {
		console.log("call user", data);
		const id = emailToSocket.get(data.email);
		const from = socketToEmail.get(socket.id);
		if (!id) return;
		socket.to(id).emit("incoming-call", { from, offer: data.offer });
	});

	socket.on("call-accepted", (data: { email: string, answer: RTCSessionDescriptionInit }) => {
		const id = emailToSocket.get(data.email);
		if (!id) return;
		socket.to(id).emit("call-accepted", { from: socketToEmail.get(socket.id), answer: data.answer });
	})
});

server.listen(5000, () => {
	console.log("listening on http://localhost:5000");
});

interface RTCSessionDescriptionInit {
	sdp?: string;
	type: "answer" | "offer" | "pranswer" | "rollback";
}
