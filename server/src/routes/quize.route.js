import express from "express";
import { createQuiz, getQuizById } from "../controllers/quiz.controller.js";

const quizeroute = express.Router();

quizeroute.post("/quizzes/:id", createQuiz);
quizeroute.get("/quiz/:id", getQuizById);

export default quizeroute;
