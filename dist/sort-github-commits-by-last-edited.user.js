// ==UserScript==
// @name         GitHub 仓库文件按提交时间排序（Sort Github Commits By Last Edited）
// @namespace    xiaohuohumax/userscripts/sort-github-commits-by-last-edited
// @version      1.2.2
// @author       xiaohuohumax
// @description  GitHub 仓库无法快速查看最新的变更文件？试试这个 GitHub 仓库文件按提交时间排序的用户脚本吧！
// @license      MIT
// @icon         https://github.githubassets.com/favicons/favicon-dark.png
// @source       https://github.com/xiaohuohumax/userscripts.git
// @downloadURL  https://raw.githubusercontent.com/xiaohuohumax/userscripts/main/dist/sort-github-commits-by-last-edited.user.js
// @updateURL    https://raw.githubusercontent.com/xiaohuohumax/userscripts/main/dist/sort-github-commits-by-last-edited.user.js
// @match        https://github.com/*
// @grant        GM_addValueChangeListener
// @grant        GM_getValue
// @grant        GM_setValue
// @noframes
// ==/UserScript==

(function () {
  'use strict';

  var __defProp = Object.defineProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
  const debounce = ({ delay }, func) => {
    let timer = void 0;
    let active = true;
    const debounced = (...args) => {
      if (active) {
        clearTimeout(timer);
        timer = setTimeout(() => {
          active && func(...args);
          timer = void 0;
        }, delay);
      } else {
        func(...args);
      }
    };
    debounced.isPending = () => {
      return timer !== void 0;
    };
    debounced.cancel = () => {
      active = false;
    };
    debounced.flush = (...args) => func(...args);
    return debounced;
  };
  const ID = "sort-github-commits-by-last-edited";
  const VERSION = "1.2.2";
  var _GM_addValueChangeListener = /* @__PURE__ */ (() => typeof GM_addValueChangeListener != "undefined" ? GM_addValueChangeListener : void 0)();
  var _GM_getValue = /* @__PURE__ */ (() => typeof GM_getValue != "undefined" ? GM_getValue : void 0)();
  var _GM_setValue = /* @__PURE__ */ (() => typeof GM_setValue != "undefined" ? GM_setValue : void 0)();
  class Store {
    constructor() {
      __publicField(this, "state", "default");
      __publicField(this, "listeners", []);
      __publicField(this, "SORT_ICON_MAP", {
        desc: "▴",
        asc: "▾",
        default: "="
      });
      this.state = _GM_getValue("state", "default");
      _GM_addValueChangeListener("state", (_key, _oldValue, newValue, remote) => {
        if (remote) {
          this.state = newValue;
          this.listeners.forEach((listener) => listener(this.state));
        }
      });
    }
    addChangeListener(listener) {
      this.listeners.push(listener);
    }
    toggleState() {
      const states = Object.keys(this.SORT_ICON_MAP);
      this.state = states[(states.indexOf(this.state) + 1) % states.length];
      _GM_setValue("state", this.state);
    }
    updateState(state) {
      this.state = state;
      _GM_setValue("state", this.state);
    }
    get sortIcon() {
      return this.SORT_ICON_MAP[this.state];
    }
  }
  const SORT_BUTTON_ID = `${ID}-sort-button`;
  const store = new Store();
  function sortRowsByState(sortButton, toggle) {
    const tableBody = document == null ? void 0 : document.querySelector(
      'table[aria-labelledby="folders-and-files"] tbody'
    );
    if (!tableBody) {
      return;
    }
    const hasSkeleton = tableBody.querySelector('div[class^="Skeleton"]');
    if (hasSkeleton) {
      return;
    }
    const rowElements = tableBody.querySelectorAll(
      'tr[class^="react-directory-row"]'
    );
    const rows = Array.from(rowElements).map((element) => {
      const relativeTimeElement = element.querySelector("relative-time");
      const id = element.getAttribute("id");
      const datetime = relativeTimeElement.getAttribute("datetime");
      return {
        element,
        date: new Date(datetime),
        id,
        index: Number(id.split("-").pop())
      };
    });
    toggle && store.toggleState();
    sortButton.textContent = store.sortIcon;
    const sortedRows = rows.sort((a, b) => {
      if (store.state === "default") {
        return a.index - b.index;
      }
      const aDate = a.date.getTime();
      const bDate = b.date.getTime();
      return store.state === "asc" ? aDate - bDate : bDate - aDate;
    });
    const viewAllFilesElement = tableBody.querySelector(
      'tr[data-testid="view-all-files-row"'
    );
    sortedRows.forEach((row) => {
      row.element.remove();
      viewAllFilesElement ? tableBody.insertBefore(row.element, viewAllFilesElement) : tableBody.appendChild(row.element);
    });
  }
  function main(observer2) {
    const latestCommit = document.querySelector(`
    [class^="OverviewContent-module"] [class^="LatestCommit-module"] > div:last-child,
    [class^="CodeView-module"] [class^="LatestCommit-module"] > div:last-child
  `);
    if (!latestCommit) {
      return;
    }
    observer2 && observer2.disconnect();
    latestCommit.style.alignItems = "center";
    let sortButton = document.getElementById(SORT_BUTTON_ID);
    if (!sortButton) {
      sortButton = document.createElement("button");
      sortButton.textContent = store.sortIcon;
      sortButton.id = SORT_BUTTON_ID;
      sortButton.title = "Sort commits by last edited";
      sortButton.style.padding = "unset";
      sortButton.style.placeContent = "center";
      sortButton.style.fontSize = "var(--text-body-size-medium)";
      sortButton.style.borderRadius = "var(--borderRadius-medium)";
      sortButton.style.backgroundColor = "var(--button-default-bgColor-rest)";
      sortButton.style.border = "var(--borderWidth-thin) solid var(--button-default-borderColor-rest)";
      sortButton.style.width = "var(--control-xsmall-size)";
      sortButton.style.height = "var(--control-xsmall-size)";
      sortButton.addEventListener("click", () => sortRowsByState(sortButton, true));
      sortButton.addEventListener("mouseenter", () => {
        sortButton.style.backgroundColor = "var(--button-default-bgColor-hover)";
      });
      sortButton.addEventListener("mouseleave", () => {
        sortButton.style.backgroundColor = "var(--button-default-bgColor-rest)";
      });
      latestCommit.appendChild(sortButton);
    }
    sortRowsByState(sortButton, false);
    observer2 && observer2.observe(document.body, {
      childList: true,
      subtree: true
    });
  }
  console.log(`${ID}(v${VERSION})`);
  const mainDebounced = debounce({ delay: 500 }, main);
  const observer = new MutationObserver(() => mainDebounced(observer));
  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
  store.addChangeListener(mainDebounced.bind(null, observer));

})();