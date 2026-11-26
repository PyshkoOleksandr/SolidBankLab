import { themeManager } from "./core/theme.js";
import { DashboardController } from "./pages/dashboardPage.js";
import { TransactionsController } from "./pages/transactionsPage.js";

function bootstrap() {
  themeManager.init();

  const page = document.body.dataset.page;
  if (page === "dashboard") {
    new DashboardController().init();
  } else if (page === "transactions") {
    new TransactionsController().init();
  }
}

document.addEventListener("DOMContentLoaded", bootstrap);
