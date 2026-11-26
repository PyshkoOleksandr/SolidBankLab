import { themeManager } from "./core/theme.js";
import { DashboardController } from "./pages/dashboardPage.js";
import { TransactionsController } from "./pages/transactionsPage.js";
import { TransferController } from "./pages/transfersPage.js";
import { SettingsController } from "./pages/settingsPage.js";

function bootstrap() {
  themeManager.init();

  const page = document.body.dataset.page;
  if (page === "dashboard") {
    new DashboardController().init();
  } else if (page === "transactions") {
    new TransactionsController().init();
  } else if (page === "transfers") {
    new TransferController().init();
  } else if (page === "settings") {
    new SettingsController().init();
  }
}

document.addEventListener("DOMContentLoaded", bootstrap);
