"use client";

import SolarIcon from "./SolarIcon";

export { default as SolarIcon } from "./SolarIcon";

export const SOLAR_ICON_MAP = {
  "BarChart3": "chart-2",
  "Bell": "bell",
  "BookOpen": "book-2",
  "CheckCircle": "check-circle",
  "ChevronDown": "alt-arrow-down",
  "Clock": "clock-circle",
  "CreditCard": "card",
  "CreditCardIcon": "card",
  "DollarSign": "dollar",
  "FileText": "document-text",
  "Gift": "gift",
  "Heart": "heart",
  "Home": "home-2",
  "ImageIcon": "gallery",
  "Layers": "layers",
  "LayoutDashboard": "widget-2",
  "Link2": "link-minimalistic-2",
  "LogOut": "logout-2",
  "Megaphone": "megaphone",
  "Menu": "hamburger-menu",
  "MessageSquare": "chat-square",
  "Moon": "moon",
  "Music": "music-library-2",
  "Package": "box",
  "PenLine": "pen-new-square",
  "QrCode": "qr-code",
  "Quote": "quote-square",
  "Search": "magnifier",
  "Settings": "settings",
  "ShoppingBag": "bag-4",
  "Sparkles": "sparkles",
  "Sun": "sun",
  "Tag": "tag",
  "User": "user",
  "UserCircle": "user-circle",
  "Users": "users-group-rounded",
  "Widget": "widget",
  "X": "close",
  "XCircle": "close-circle"
};

function createSolarIcon(baseName, displayName) {

  function WrappedSolarIcon(props) {

    return <SolarIcon name={baseName} {...props} />;

  }

  WrappedSolarIcon.displayName = displayName || baseName;

  return WrappedSolarIcon;

}

export const BarChart3 = createSolarIcon("chart-2", "SolarBarChart3");
export const Bell = createSolarIcon("bell", "SolarBell");
export const BookOpen = createSolarIcon("book-2", "SolarBookOpen");
export const CheckCircle = createSolarIcon("check-circle", "SolarCheckCircle");
export const ChevronDown = createSolarIcon("alt-arrow-down", "SolarChevronDown");
export const Clock = createSolarIcon("clock-circle", "SolarClock");
export const CreditCard = createSolarIcon("card", "SolarCreditCard");
export const CreditCardIcon = createSolarIcon("card", "SolarCreditCardIcon");
export const DollarSign = createSolarIcon("dollar", "SolarDollarSign");
export const FileText = createSolarIcon("document-text", "SolarFileText");
export const Gift = createSolarIcon("gift", "SolarGift");
export const Heart = createSolarIcon("heart", "SolarHeart");
export const Home = createSolarIcon("home-2", "SolarHome");
export const ImageIcon = createSolarIcon("gallery", "SolarImageIcon");
export const Layers = createSolarIcon("layers", "SolarLayers");
export const LayoutDashboard = createSolarIcon("widget-2", "SolarLayoutDashboard");
export const Link2 = createSolarIcon("link-minimalistic-2", "SolarLink2");
export const LogOut = createSolarIcon("logout-2", "SolarLogOut");
export const Megaphone = createSolarIcon("megaphone", "SolarMegaphone");
export const Menu = createSolarIcon("hamburger-menu", "SolarMenu");
export const MessageSquare = createSolarIcon("chat-square", "SolarMessageSquare");
export const Moon = createSolarIcon("moon", "SolarMoon");
export const Music = createSolarIcon("music-library-2", "SolarMusic");
export const Package = createSolarIcon("box", "SolarPackage");
export const PenLine = createSolarIcon("pen-new-square", "SolarPenLine");
export const QrCode = createSolarIcon("qr-code", "SolarQrCode");
export const Quote = createSolarIcon("quote-square", "SolarQuote");
export const Search = createSolarIcon("magnifier", "SolarSearch");
export const Settings = createSolarIcon("settings", "SolarSettings");
export const ShoppingBag = createSolarIcon("bag-4", "SolarShoppingBag");
export const Sparkles = createSolarIcon("sparkles", "SolarSparkles");
export const Sun = createSolarIcon("sun", "SolarSun");
export const Tag = createSolarIcon("tag", "SolarTag");
export const User = createSolarIcon("user", "SolarUser");
export const UserCircle = createSolarIcon("user-circle", "SolarUserCircle");
export const Users = createSolarIcon("users-group-rounded", "SolarUsers");
export const Widget = createSolarIcon("widget", "SolarWidget");
export const X = createSolarIcon("close", "SolarX");
export const XCircle = createSolarIcon("close-circle", "SolarXCircle");
