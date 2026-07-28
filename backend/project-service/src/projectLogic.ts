export type TaskStatus = "todo" | "in_progress" | "blocked" | "done";
export type ProjectStatus = "planning" | "active" | "blocked" | "completed" | "archived";

export type TaskSummary = {
  status: TaskStatus;
};

export function calculateProjectStatus(tasks: TaskSummary[]): ProjectStatus {
  if (tasks.length === 0) {
    return "planning";
  }

  if (tasks.some((task) => task.status === "blocked")) {
    return "blocked";
  }

  if (tasks.every((task) => task.status === "done")) {
    return "completed";
  }

  if (tasks.some((task) => task.status === "in_progress" || task.status === "done")) {
    return "active";
  }

  return "planning";
}

export function calculateProjectHealth(tasks: TaskSummary[]) {
  if (tasks.some((task) => task.status === "blocked")) {
    return "red";
  }

  const incompleteTasks = tasks.filter((task) => task.status !== "done").length;
  if (incompleteTasks > 5) {
    return "yellow";
  }

  return "green";
}
