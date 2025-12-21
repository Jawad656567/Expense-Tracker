let openInstance = null;
let globalListenersBound = false;
let instanceCounter = 0;

function isReducedMotion() {
  return (
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function bindGlobalListenersOnce() {
  if (globalListenersBound) return;
  globalListenersBound = true;

  document.addEventListener("click", (event) => {
    if (!openInstance) return;
    const target = event.target;
    if (
      openInstance.trigger.contains(target) ||
      openInstance.panel.contains(target)
    )
      return;
    openInstance.close();
  });

  document.addEventListener(
    "scroll",
    (event) => {
      if (!openInstance) return;
      if (openInstance.panel.contains(event.target)) return; // internal option-list scroll is fine
      openInstance.reposition();
    },
    true,
  );

  window.addEventListener("resize", () => {
    if (openInstance) openInstance.reposition();
  });

  document.addEventListener("keydown", (event) => {
    if (!openInstance) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopImmediatePropagation();
      openInstance.close({ refocusTrigger: true });
    }
  });
}

/**
 * Enhances a native <select> with a custom trigger + listbox panel.
 * @param {HTMLSelectElement} selectEl
 * @param {{ searchable?: boolean, icon?: string, searchPlaceholder?: string }} config
 * @returns {{ refresh: () => void, destroy: () => void, setValue: (v: string) => void }}
 */
export function enhanceSelect(selectEl, config = {}) {
  bindGlobalListenersOnce();

  const {
    searchable = false,
    icon = null,
    searchPlaceholder = "Search…",
  } = config;
  const instanceId = `dd-${selectEl.id || "field"}-${++instanceCounter}`;

  selectEl.classList.add("dd-native-hidden");
  selectEl.setAttribute("aria-hidden", "true");
  selectEl.tabIndex = -1;

  const wrapper = document.createElement("div");
  wrapper.className = "dd";

  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "dd-trigger";
  trigger.id = `${instanceId}-trigger`;
  trigger.setAttribute("aria-haspopup", "listbox");
  trigger.setAttribute("aria-expanded", "false");
  trigger.setAttribute("aria-controls", `${instanceId}-panel`);

  if (icon) {
    const triggerIcon = document.createElement("i");
    triggerIcon.className = `fa-solid ${icon} dd-icon`;
    triggerIcon.setAttribute("aria-hidden", "true");
    trigger.appendChild(triggerIcon);
  }

  const valueLabel = document.createElement("span");
  valueLabel.className = "dd-value";
  trigger.appendChild(valueLabel);

  const chevron = document.createElement("i");
  chevron.className = "fa-solid fa-chevron-down dd-chevron";
  chevron.setAttribute("aria-hidden", "true");
  trigger.appendChild(chevron);

  wrapper.appendChild(trigger);
  selectEl.insertAdjacentElement("afterend", wrapper);

  const panel = document.createElement("div");
  panel.className = "dd-panel";
  panel.id = `${instanceId}-panel`;
  panel.setAttribute("role", "listbox");
  panel.setAttribute("aria-labelledby", trigger.id);
  panel.tabIndex = -1;
  panel.hidden = true;

  let searchInput = null;
  if (searchable) {
    const searchWrap = document.createElement("div");
    searchWrap.className = "dd-search";
    const searchIcon = document.createElement("i");
    searchIcon.className = "fa-solid fa-magnifying-glass";
    searchIcon.setAttribute("aria-hidden", "true");
    searchInput = document.createElement("input");
    searchInput.type = "text";
    searchInput.className = "dd-search-input";
    searchInput.placeholder = searchPlaceholder;
    searchInput.setAttribute("aria-label", searchPlaceholder);
    searchWrap.append(searchIcon, searchInput);
    panel.appendChild(searchWrap);
  }

  const optionsList = document.createElement("ul");
  optionsList.className = "dd-options";
  optionsList.setAttribute("role", "presentation");
  panel.appendChild(optionsList);

  const emptyMessage = document.createElement("p");
  emptyMessage.className = "dd-empty";
  emptyMessage.textContent = "No matches";
  emptyMessage.hidden = true;
  panel.appendChild(emptyMessage);

  document.body.appendChild(panel);

  let activeIndex = -1;
  let typeaheadBuffer = "";
  let typeaheadTimer = null;

  function optionEntries() {
    return Array.from(selectEl.options).map((option, index) => ({
      option,
      index,
    }));
  }

  function visibleOptionButtons() {
    return Array.from(optionsList.querySelectorAll(".dd-option"));
  }

  function syncTriggerLabel() {
    const selected = selectEl.options[selectEl.selectedIndex];
    valueLabel.textContent = selected ? selected.textContent : "";
  }

  function buildOptions(filterText = "") {
    optionsList.innerHTML = "";
    const normalizedFilter = filterText.trim().toLowerCase();
    let visibleCount = 0;

    optionEntries().forEach(({ option, index }) => {
      const label = option.textContent;
      if (normalizedFilter && !label.toLowerCase().includes(normalizedFilter))
        return;

      visibleCount += 1;
      const li = document.createElement("li");
      li.className = "dd-option";
      li.id = `${instanceId}-opt-${index}`;
      li.setAttribute("role", "option");
      li.dataset.index = String(index);
      li.tabIndex = -1;

      const isSelected = index === selectEl.selectedIndex;
      li.setAttribute("aria-selected", String(isSelected));
      li.classList.toggle("is-selected", isSelected);
      if (option.disabled) {
        li.classList.add("is-disabled");
        li.setAttribute("aria-disabled", "true");
      }

      const labelSpan = document.createElement("span");
      labelSpan.className = "dd-option-label";
      labelSpan.textContent = label;
      li.appendChild(labelSpan);

      const check = document.createElement("i");
      check.className = "fa-solid fa-check dd-check";
      check.setAttribute("aria-hidden", "true");
      li.appendChild(check);

      li.addEventListener("click", () => {
        if (option.disabled) return;
        selectValue(index);
        close({ refocusTrigger: true });
      });

      optionsList.appendChild(li);
    });

    emptyMessage.hidden = visibleCount > 0;
    activeIndex = -1;
  }

  function selectValue(index) {
    if (selectEl.selectedIndex === index) return;
    selectEl.selectedIndex = index;
    syncTriggerLabel();
    buildOptions(searchInput ? searchInput.value : "");
    selectEl.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function setActive(index) {
    const buttons = visibleOptionButtons();
    buttons.forEach((btn) => btn.classList.remove("is-active"));
    activeIndex = index;
    const target = buttons[index];
    if (target) {
      target.classList.add("is-active");
      target.scrollIntoView({ block: "nearest" });
      panel.setAttribute("aria-activedescendant", target.id);
    }
  }

  function moveActive(delta) {
    const buttons = visibleOptionButtons();
    if (buttons.length === 0) return;
    let next = activeIndex + delta;
    next = Math.max(0, Math.min(buttons.length - 1, next));
    setActive(next);
  }

  function reposition() {
    if (panel.hidden) return;
    const rect = trigger.getBoundingClientRect();
    const panelHeight = panel.offsetHeight;
    const viewportHeight = window.innerHeight;
    const viewportWidth = window.innerWidth;
    const margin = 8;

    const spaceBelow = viewportHeight - rect.bottom;
    const openUpward =
      spaceBelow < panelHeight + margin && rect.top > panelHeight + margin;

    panel.style.width = `${Math.max(rect.width, 200)}px`;
    panel.style.left = `${Math.min(Math.max(margin, rect.left), viewportWidth - panel.offsetWidth - margin)}px`;

    if (openUpward) {
      panel.style.top = "";
      panel.style.bottom = `${viewportHeight - rect.top + 6}px`;
      panel.classList.add("dd-panel--upward");
    } else {
      panel.style.bottom = "";
      panel.style.top = `${rect.bottom + 6}px`;
      panel.classList.remove("dd-panel--upward");
    }
  }

  function open() {
    if (openInstance === controller) return;
    if (openInstance) openInstance.close();

    buildOptions();
    panel.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
    wrapper.classList.add("is-open");
    reposition();

    requestAnimationFrame(() => {
      panel.classList.add("is-visible");
    });

    openInstance = controller;

    const selectedButton = optionsList.querySelector(".is-selected");
    const selectedIndex = selectedButton
      ? Number(selectedButton.dataset.index)
      : 0;
    setActive(
      Math.max(
        0,
        visibleOptionButtons().findIndex(
          (btn) => Number(btn.dataset.index) === selectedIndex,
        ),
      ),
    );

    if (searchInput) {
      searchInput.value = "";
      searchInput.focus();
    } else {
      panel.focus();
    }
  }

  function close({ refocusTrigger = false } = {}) {
    if (openInstance === controller) openInstance = null;
    panel.classList.remove("is-visible");
    trigger.setAttribute("aria-expanded", "false");
    wrapper.classList.remove("is-open");
    panel.removeAttribute("aria-activedescendant");

    const finish = () => {
      panel.hidden = true;
    };
    if (isReducedMotion()) {
      finish();
    } else {
      setTimeout(finish, 160);
    }

    if (refocusTrigger) trigger.focus();
  }

  function handleTriggerKeydown(event) {
    const openKeys = ["Enter", " ", "ArrowDown", "ArrowUp"];
    if (panel.hidden) {
      if (openKeys.includes(event.key)) {
        event.preventDefault();
        open();
        if (event.key === "ArrowUp") moveActive(-1);
      }
      return;
    }
  }

  function handlePanelKeydown(event) {
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        moveActive(1);
        break;
      case "ArrowUp":
        event.preventDefault();
        moveActive(-1);
        break;
      case "Home":
        event.preventDefault();
        setActive(0);
        break;
      case "End":
        event.preventDefault();
        setActive(visibleOptionButtons().length - 1);
        break;
      case "Enter":
      case " ": {
        if (document.activeElement === searchInput && event.key === " ") return;
        event.preventDefault();
        const buttons = visibleOptionButtons();
        const target = buttons[activeIndex];
        if (target) {
          selectValue(Number(target.dataset.index));
          close({ refocusTrigger: true });
        }
        break;
      }
      case "Tab":
        close();
        break;
      default:
        if (!searchInput && event.key.length === 1) {
          handleTypeahead(event.key);
        }
    }
  }

  function handleTypeahead(char) {
    typeaheadBuffer += char.toLowerCase();
    clearTimeout(typeaheadTimer);
    typeaheadTimer = setTimeout(() => {
      typeaheadBuffer = "";
    }, 600);

    const buttons = visibleOptionButtons();
    const match = buttons.findIndex((btn) =>
      btn.textContent.trim().toLowerCase().startsWith(typeaheadBuffer),
    );
    if (match !== -1) setActive(match);
  }

  trigger.addEventListener("click", () => {
    if (panel.hidden) {
      open();
    } else {
      close();
    }
  });
  trigger.addEventListener("keydown", handleTriggerKeydown);
  panel.addEventListener("keydown", handlePanelKeydown);
  if (searchInput) {
    searchInput.addEventListener("input", () =>
      buildOptions(searchInput.value),
    );
  }

  syncTriggerLabel();

  const controller = {
    refresh() {
      syncTriggerLabel();
      if (!panel.hidden) buildOptions(searchInput ? searchInput.value : "");
    },
    setValue(value) {
      const index = Array.from(selectEl.options).findIndex(
        (option) => option.value === value,
      );
      if (index !== -1) selectValue(index);
    },
    open,
    close,
    reposition,
    destroy() {
      if (openInstance === controller) openInstance = null;
      wrapper.remove();
      panel.remove();
      selectEl.classList.remove("dd-native-hidden");
      selectEl.removeAttribute("aria-hidden");
      selectEl.tabIndex = 0;
    },
  };

  return controller;
}
