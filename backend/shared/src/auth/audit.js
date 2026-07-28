"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.auditEvent = auditEvent;
const prismaClient_1 = __importDefault(require("../db/prismaClient"));
async function auditEvent(event, payload) {
    try {
        await prismaClient_1.default.auditLog.create({ data: { event, payload } });
    }
    catch (err) {
        console.warn('audit write failed', err);
    }
}
