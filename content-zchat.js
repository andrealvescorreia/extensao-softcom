const trialNotificationXPath = "/html/body/div[2]/div/div/main/a";
const currentAttendantXpath =
  "/html/body/div[2]/div/div/main/div/div/div[1]/div[2]/div[2]/select[2]";
const clientModalNotesContainerXPath =
  "/html/body/div[2]/div/div/main/div/div[2]/div/div[3]/div/div[1]/div[1]/label[6]";

function adjustAtendimentoPageStyling() {
  const trialNotificationElement = getElementByXPath(trialNotificationXPath);
  if (trialNotificationElement) {
    trialNotificationElement.style.display = "none";
  }
  ensureClientModalExtensionButtons();
}

function ensureClientModalExtensionButtons() {
  const clientModalHeader = getElementByXPath(clientModalNotesContainerXPath);
  if (
    !clientModalHeader ||
    clientModalHeader.querySelector("#softcom-extension-buttons-container")
  ) {
    return;
  }

  const buttonsContainer = document.createElement("div");
  buttonsContainer.id = "softcom-extension-buttons-container";
  buttonsContainer.classList.add("pt-1.5");
  clientModalHeader.appendChild(buttonsContainer);

  const chatAntigoController = new ChatClientController({
    headerIdentifier: {
      type: SelectorType.ID,
      identifier: "softcom-extension-buttons-container",
    },
    clientNameIdentifier: {
      type: SelectorType.XPATH,
      identifier:
        "/html/body/div[2]/div/div/main/div/div/div[2]/div[1]/div[1]/div[1]/div/div[1]/h2/span/span",
    },
    clientPhoneIdentifier: {
      type: SelectorType.XPATH,
      identifier:
        "/html/body/div[2]/div/div/main/div/div/div[2]/div[1]/div[1]/div[1]/div/div[2]/span[1]",
    },
    clientCodeIdentifier: {
      type: SelectorType.XPATH,
      identifier:
        "/html/body/div[2]/div/div/main/div/div[2]/div/div[3]/div/div[1]/div[1]/label[6]/textarea",
    },
    darkModeClass: "dark",
  });

  chatAntigoController.init();
}

function isAtendimentoPage() {
  return (
    window.location.hostname === "crm.myzchat.com" &&
    window.location.pathname.replace(/\/$/, "") === "/atendimento"
  );
}

let atendimentoTimeout;
let atendimentoRouteActive = false;
let clientModalObserver;
let lastTextArea;
let lastCurrentAttendant;
let privateNoteContainerElement;

function setCurrentAttendantDefault() {
  const currentAttendant = getElementByXPath(currentAttendantXpath);
  if (!currentAttendant || currentAttendant === lastCurrentAttendant) return;

  const valueChanged = currentAttendant.value !== "me";
  currentAttendant.value = "me";

  if (currentAttendant.value === "me") {
    lastCurrentAttendant = currentAttendant;
    if (valueChanged) {
      currentAttendant.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }
}

function handleAtendimentoRoute() {
  const isActive = isAtendimentoPage();

  if (!isActive) {
    clearTimeout(atendimentoTimeout);
    clientModalObserver?.disconnect();
    clientModalObserver = null;

    lastCurrentAttendant = null;
    privateNoteContainerElement = null;
    atendimentoRouteActive = false;
    return;
  }

  if (atendimentoRouteActive) return;

  atendimentoRouteActive = true;
  clientModalObserver = new MutationObserver(() => {
    ensureClientModalExtensionButtons();
  });
  clientModalObserver.observe(document.body, {
    childList: true,
    subtree: true,
  });

  atendimentoTimeout = setTimeout(() => {
    setCurrentAttendantDefault();
    adjustAtendimentoPageStyling();
  }, 500);
}

window.addEventListener("popstate", handleAtendimentoRoute);

for (const method of ["pushState", "replaceState"]) {
  const originalMethod = history[method];

  history[method] = function (...args) {
    const result = originalMethod.apply(this, args);
    handleAtendimentoRoute();
    return result;
  };
}

setInterval(handleAtendimentoRoute, 1000);
