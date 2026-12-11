import assert from "node:assert/strict";
import test from "node:test";
import { normalizeCallMessage, normalizeContactEmail, parseIceServers, validateCallSignal } from "../lib/communication.ts";

test("contact email is normalized and malformed addresses are rejected", () => {
  assert.equal(normalizeContactEmail("  TEAM@EXAMPLE.COM "), "team@example.com");
  assert.equal(normalizeContactEmail("not-an-email"), null);
  assert.equal(normalizeContactEmail("a@b.c"), null);
  assert.equal(normalizeContactEmail("x".repeat(250) + "@example.com"), null);
});

test("call chat messages are trimmed and bounded", () => {
  assert.equal(normalizeCallMessage("  Hola  "), "Hola");
  assert.equal(normalizeCallMessage("  \n "), null);
  assert.equal(normalizeCallMessage("x".repeat(2001)), null);
  assert.equal(normalizeCallMessage({ body: "hola" }), null);
});

test("WebRTC signals must match their type and stay within the accepted shape", () => {
  assert.equal(validateCallSignal("offer", { type: "offer", sdp: "v=0" }), true);
  assert.equal(validateCallSignal("answer", { type: "offer", sdp: "v=0" }), false);
  assert.equal(validateCallSignal("offer", { type: "offer", sdp: "" }), false);
  assert.equal(validateCallSignal("candidate", { candidate: "candidate:1", sdpMid: "0", sdpMLineIndex: 0 }), true);
  assert.equal(validateCallSignal("candidate", { candidate: "x".repeat(5001), sdpMid: "0", sdpMLineIndex: 0 }), false);
  assert.equal(validateCallSignal("hangup", {}), false);
});

test("ICE server configuration has a safe STUN fallback and rejects malformed entries", () => {
  assert.deepEqual(parseIceServers(undefined), [{ urls: "stun:stun.l.google.com:19302" }]);
  assert.deepEqual(parseIceServers("not-json"), [{ urls: "stun:stun.l.google.com:19302" }]);
  assert.deepEqual(parseIceServers(JSON.stringify([{ urls: "turn:turn.example.net", username: "u", credential: "p" }])), [
    { urls: "turn:turn.example.net", username: "u", credential: "p" },
  ]);
  assert.deepEqual(parseIceServers(JSON.stringify([{ urls: "javascript:alert(1)" }])), [{ urls: "stun:stun.l.google.com:19302" }]);
});