import { Router } from "express";
import { createTaskSchema, updateTaskSchema, type TaskStage } from "@app/shared";
import { asyncHandler, validateBody } from "../../shared/http.js";
import * as taskService from "./task.service.js";

export const tasksRouter = Router();

tasksRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const tasks = await taskService.listTasks({
      planId: req.query.planId as string | undefined,
      modelId: req.query.modelId as string | undefined,
      weekKey: req.query.weekKey as string | undefined,
      date: req.query.date as string | undefined,
      stage: req.query.stage as TaskStage | undefined
    });
    res.json({ data: tasks });
  })
);

tasksRouter.post(
  "/",
  validateBody(createTaskSchema),
  asyncHandler(async (req, res) => {
    const task = await taskService.createTask(req.body);
    res.status(201).json({ data: task });
  })
);

tasksRouter.patch(
  "/:id",
  validateBody(updateTaskSchema),
  asyncHandler(async (req, res) => {
    const task = await taskService.updateTask(String(req.params.id), req.body);
    res.json({ data: task });
  })
);

tasksRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await taskService.deleteTask(String(req.params.id));
    res.status(204).send();
  })
);
