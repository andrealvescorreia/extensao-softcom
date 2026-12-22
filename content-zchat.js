const headerXPath = "/html/body/div[2]/div/header";
const trialNotificationXPath = "/html/body/div[2]/div/div/main/a";
const chatOuterContainerXPath = "/html/body/div[2]/div/div/main";
const chatInnerContainerXPath = "/html/body/div[2]/div/div/main/div";
const textAreaXPath = "/html/body/div[2]/div/div/main/div/div[3]/div[2]/form";
const chatCounterHeaderXPath = "/html/body/div[2]/div/div/main/div/div[1]";
const currentAttendantXpath =
  "/html/body/div[2]/div/div/main/div/div[3]/div[1]/div[2]/div[2]/select[2]";

const chatBottomButtonsContainerXPath =
  "/html/body/div[2]/div/div/main/div/div[3]/div[2]/form/div[2]/div[1]";
const privateNoteContainerXPath =
  "/html/body/div[2]/div/div/main/div/div[3]/div[2]/form/div[1]/div";

const clientModalInnerContainerXPath =
  "/html/body/div[2]/div/div/main/div/div[4]/div/div[3]/div/div[1]/div[1]/label[7]";

function adjustChatStyling() {
  // opcionais (escolha do usuario)
  const header = getElementByXPath(headerXPath);
  if (header) {
    header.style.display = "none";
  }
  const trialNotificationElement = getElementByXPath(trialNotificationXPath);
  if (trialNotificationElement) {
    trialNotificationElement.style.display = "none";
  }
  const chatCounterHeader = getElementByXPath(chatCounterHeaderXPath);
  if (chatCounterHeader) {
    chatCounterHeader.style.display = "none";
  }

  // mandatórios (melhorias)
  if (header) {
    header.classList.remove("py-3.5");
    header.classList.add("py-1.5");
  }

  const chatOuterContainer = getElementByXPath(chatOuterContainerXPath);
  if (chatOuterContainer) {
    chatOuterContainer.classList.remove("p-6");
    chatOuterContainer.classList.add("p-2");
  }

  const chatInnerContainer = getElementByXPath(chatInnerContainerXPath);
  if (chatInnerContainer) {
    chatInnerContainer.classList.add("h-full");
  }

  const textArea = getElementByXPath(textAreaXPath);
  if (textArea) {
    textArea.classList.remove("py-4");
    textArea.classList.add("py-1");

    textArea.classList.remove("space-y-3");
    textArea.classList.add("space-y-0.5");
  }

  const chatBottomButtonsContainer = getElementByXPath(
    chatBottomButtonsContainerXPath,
  );
  if (chatBottomButtonsContainer) {
    movePrivateNoteContainer(chatBottomButtonsContainer);
  }

  ensureClientModalExtensionButtons();
}

function ensureClientModalExtensionButtons() {
  const clientModalHeader = getElementByXPath(clientModalInnerContainerXPath);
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
        "/html/body/div[2]/div/div/main/div/div[3]/div[2]/div[1]/div[1]/div[1]/div/h2/span/span",
    },
    clientPhoneIdentifier: {
      type: SelectorType.XPATH,
      identifier:
        "/html/body/div[2]/div/div/main/div/div[3]/div[2]/div[1]/div[1]/div[1]/div/div/span[1]",
    },
    clientCodeIdentifier: {
      type: SelectorType.XPATH,
      identifier:
        "/html/body/div[2]/div/div/main/div/div[4]/div/div[3]/div/div[1]/div[1]/label[7]/div/input",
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
let textAreaObserver;
let lastTextArea;
let lastCurrentAttendant;
let privateNoteContainerElement;

function movePrivateNoteContainer(chatBottomButtonsContainer) {
  const containerAtOriginalPath = getElementByXPath(privateNoteContainerXPath);
  const privateNoteContainer =
    containerAtOriginalPath ||
    (privateNoteContainerElement?.isConnected
      ? privateNoteContainerElement
      : null);

  if (!privateNoteContainer) return;

  privateNoteContainerElement = privateNoteContainer;
  if (!chatBottomButtonsContainer.contains(privateNoteContainer)) {
    chatBottomButtonsContainer.appendChild(privateNoteContainer);
  }
}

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

function applyChatStylingToCurrentTextArea() {
  lastTextArea = getElementByXPath(textAreaXPath);
  setCurrentAttendantDefault();
  adjustChatStyling();
}

function observeTextAreaRemounts() {
  textAreaObserver = new MutationObserver(() => {
    setCurrentAttendantDefault();
    ensureClientModalExtensionButtons();

    const chatBottomButtonsContainer = getElementByXPath(
      chatBottomButtonsContainerXPath,
    );
    if (chatBottomButtonsContainer) {
      movePrivateNoteContainer(chatBottomButtonsContainer);
    }

    const textArea = getElementByXPath(textAreaXPath);
    if (textArea && textArea !== lastTextArea) {
      applyChatStylingToCurrentTextArea();
    }
  });

  textAreaObserver.observe(document.body, { childList: true, subtree: true });
}

function handleAtendimentoRoute() {
  const isActive = isAtendimentoPage();

  if (!isActive) {
    clearTimeout(atendimentoTimeout);
    textAreaObserver?.disconnect();
    textAreaObserver = null;
    lastTextArea = null;
    lastCurrentAttendant = null;
    privateNoteContainerElement = null;
    atendimentoRouteActive = false;
    return;
  }

  if (atendimentoRouteActive) return;

  atendimentoRouteActive = true;
  observeTextAreaRemounts();
  atendimentoTimeout = setTimeout(applyChatStylingToCurrentTextArea, 500);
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
