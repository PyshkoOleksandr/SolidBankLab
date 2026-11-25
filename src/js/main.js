import { themeManager } from "./core/theme.js";
import { DashboardController } from "./pages/dashboardPage.js";

function bootstrap() {
  themeManager.init();

  const page = document.body.dataset.page;
  if (page === "dashboard") {
    const controller = new DashboardController();
    controller.init();
  }
}

document.addEventListener("DOMContentLoaded", bootstrap);
