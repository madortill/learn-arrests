import React, {
  useState,
  useCallback,
  useEffect,
  useMemo,
  useLayoutEffect,
} from 'react';

import LoadingScreen from '../LoadingScreen/LoadingScreen';
import DesktopOnlyScreen from '../DesktopOnlyScreen/DesktopOnlyScreen';
import stages from '../../data/stages.json';
import './System.css';

import Tablet from '../Tablet/Tablet';
import BookendScreen from '../BookendScreen/BookendScreen';
import EmptyState from '../EmptyState/EmptyState';
import SpeechBubble from '../SpeechBubble/SpeechBubble';
import FlipCards from '../FlipCards/FlipCards';
import ChecklistScreen from '../ChecklistScreen/ChecklistScreen';
import DepositsBtn from '../DepositsBtn/DepositsBtn';
import ParkingButton from '../ParkingButton/ParkingButton';
import DrivingScreen from '../DrivingScreen/DrivingScreen';
import DrivingBackground from '../DrivingBackground/DrivingBackground';
import DoorsScreen from '../DoorsScreen/DoorsScreen';
import WriteboardScreen from '../WriteboardScreen/WriteboardScreen';

import ContinueBtn from '../ContinueBtn/ContinueBtn';
import About from '../About/About';
import Levels, { LevelsBtn } from '../Levels/Levels';
import ReturnBtn from '../ReturnBtn/ReturnBtn';

import bgBookend from '../../assets/bg-bookend.png';
import idfLogos from '../../assets/idf-logos.png';
import bg1 from '../../assets/backgrounds/bg-1.png';
import bg2 from '../../assets/backgrounds/bg-2.png';
import bg3 from '../../assets/backgrounds/bg-3.png';
import bg4 from '../../assets/backgrounds/bg-4.png';
import bg5 from '../../assets/backgrounds/bg-5.png';
import bg6 from '../../assets/backgrounds/bg-6.png';
import whiteboardFrames from '../../assets/backgrounds/whiteboard_frames.png';
import roadBg from '../../assets/road_bg.png';
import dashboardFrame from '../../assets/dashboard_frame.png';
import steeringWheel from '../../assets/steering_wheel.png';
// כאשר תשני את שם קובץ הדמות, עדכני כאן את השם החדש:
import characterImg from '../../assets/backgrounds/דמות.png';

// מיפוי אוטומטי של כל קובצי התמונות ב-src/assets לטעינה מוקדמת (Preload)
const bundledAssetModules = import.meta.glob(
  '../../assets/**/*.{png,jpg,jpeg,webp,gif,svg}',
  { eager: true, import: 'default' }
);

const bundledAssetsByFileName = Object.entries(bundledAssetModules).reduce(
  (acc, [fullPath, resolvedUrl]) => {
    const fileName = fullPath.split('/').pop();
    if (fileName && typeof resolvedUrl === 'string') {
      acc[fileName] = resolvedUrl;
    }
    return acc;
  },
  {}
);
// כל כתובות התמונות שנארזו באפליקציה (כולל אלו שמשמשות קומפוננטות ו-CSS ולא מופיעות ב-stages.json)
const ALL_BUNDLED_ASSET_URLS = Array.from(
  new Set(Object.values(bundledAssetModules).filter((u) => typeof u === 'string'))
);

// שומר הפניה חזקה לכל תמונה שנטענה ופוענחה.
// בלי זה הדפדפן משחרר את התמונה המפוענחת (Garbage Collection) מיד אחרי הטעינה,
// ובפעם הראשונה שהרקע מצויר הוא נטען ומפוענח מחדש - וזה בדיוק הפיגור שרואים.
const retainedImages = new Map();

// ==========================================
// זיהוי טלפון נייד (לאורך או לרוחב)
// ==========================================

// זיהוי טלפונים בלבד לפי ה-User Agent (בכוונה בלי iPad / טאבלטים)
const MOBILE_PHONE_UA_PATTERN =
  /Android.*Mobile|webOS|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i;

// מסך פיזי קטן מזה נחשב טלפון (בלי קשר לגודל החלון בדפדפן)
const PHONE_MAX_SCREEN_SIDE = 500;

function checkIsMobilePhone() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }

  // 1. User Agent של טלפון
  const hasPhoneUserAgent = MOBILE_PHONE_UA_PATTERN.test(
    navigator.userAgent || ''
  );

  // 2. מכשיר מגע עם מסך פיזי קטן (טלפון שמזייף User Agent של מחשב)
  const isTouchDevice = window.matchMedia('(pointer: coarse)').matches;
  const smallestScreenSide = Math.min(window.screen.width, window.screen.height);
  const isSmallTouchScreen =
    isTouchDevice && smallestScreenSide > 0 && smallestScreenSide <= PHONE_MAX_SCREEN_SIDE;

  return hasPhoneUserAgent || isSmallTouchScreen;
}

// ==========================================
// מיפוי קומפוננטות ורקעים
// ==========================================

const componentMap = {
  Tablet,
  BookendScreen,
  EmptyState,
  SpeechBubble,
  FlipCards,
  ChecklistScreen,
  DepositsBtn,
  ParkingButton,
  DrivingScreen,
  WriteboardScreen,
};

const backgroundMap = {
  'bg-1': bg1,
  'bg-2': bg2,
  'bg-3': bg3,
  'bg-4': bg4,
  'bg-5': bg5,
  'bg-6': bg6,
  whiteboard_frames: whiteboardFrames,
};

const CHARACTER_OVERLAY_BACKGROUNDS = ['bg-3', 'bg-5'];

// נקודת הפה בתוך תמונת הדמות (באחוזים מרוחב וגובה תמונת הדמות)
const CHARACTER_MOUTH_ANCHOR = {
  x: 0.65,
  y: 0.115,
};

// יחס מסך הייחוס (1440x1024) לתיאום מיקום זנב בועת הדיבור
const REFERENCE_ASPECT_RATIO = 1440 / 1024;

// ==========================================
// חישוב מיקום רספונסיבי לדמות מול קצה בועת הדיבור
// ==========================================

function getCalibratedTailYPercent(basePercent, width, height) {
  if (!width || !height) return basePercent;

  const aspectRatio = width / height;
  const deltaRatio = aspectRatio - REFERENCE_ASPECT_RATIO;
  const offset = deltaRatio * 13.8;
  const calibrated = basePercent - offset;

  return Math.max(0, Math.min(100, calibrated));
}

function parseCoordinateX(value, totalWidth) {
  if (typeof value === 'number') return value;
  if (typeof value !== 'string') return 0;

  const trimmed = value.trim();
  if (trimmed.endsWith('%')) {
    return (parseFloat(trimmed) / 100) * totalWidth;
  }
  return parseFloat(trimmed) || 0;
}

function resolveCalibratedTailY(rawY, width, height) {
  if (rawY === undefined || rawY === null || rawY === '') {
    return (getCalibratedTailYPercent(30, width, height) / 100) * height;
  }

  if (typeof rawY === 'string' && rawY.trim().endsWith('%')) {
    const basePercent = parseFloat(rawY);
    return (getCalibratedTailYPercent(basePercent, width, height) / 100) * height;
  }

  if (typeof rawY === 'number') {
    return (getCalibratedTailYPercent(rawY, width, height) / 100) * height;
  }

  return parseFloat(rawY) || 0;
}

function extractStageTailTarget(stepData) {
  if (!stepData) return null;

  if (stepData.secondaryComponent?.type === 'SpeechBubble') {
    const target = stepData.secondaryComponent.props?.tailTarget;
    if (target) return target;
  }

  if (stepData.primaryComponent?.type === 'SpeechBubble') {
    const target = stepData.primaryComponent.props?.tailTarget;
    if (target) return target;
  }

  return null;
}

// ==========================================
// הגדרות מסדרון הדלתות, מעברים, טעינה ושמירת התקדמות
// ==========================================

const DOORS_ENTRY_STAGE = 23;
const DOORS_EXIT_STAGE = 28;
const DOOR_STAGES = [24, 25, 26, 27];
const FIRST_TRANSITION_STAGE = 12;
const SECOND_TRANSITION_STAGE = 21;
const TRANSITION_STAGES = [FIRST_TRANSITION_STAGE, SECOND_TRANSITION_STAGE];

const INITIAL_POST_LOAD_HOLD_MS = 1200; // השהיה קצרה (מתחת ל-2 שניות) בסיום הטעינה הראשונית
const VEHICLE_MIN_DISPLAY_MS = 3000; // במצב הרכב — תמיד מוצג לפחות 3 שניות
const VEHICLE_POST_LOAD_HOLD_MS = 800; // השהיה קצרה אם הטעינה עצמה לקחה מעל 3 שניות
const IMAGE_LOAD_TIMEOUT_MS = 15000;
const PROGRESS_STORAGE_KEY = 'lomda-progress';

const IMAGE_FILE_PATTERN = /\.(png|jpe?g|webp|gif|svg)$/i;

const getStageNumber = (page, index) =>
  Number(page?.step ?? page?.id ?? index + 1);

// קובע איזה מקטע צריך לטעון כשפותחים את הלומדה עם התקדמות שמורה.
function getLoadingStageForStep(pages, stepIndex) {
  const stageNumber = getStageNumber(pages[stepIndex], stepIndex);

  if (stageNumber <= FIRST_TRANSITION_STAGE) return 'initial';
  if (stageNumber <= SECOND_TRANSITION_STAGE) return 'transition-1';

  return 'transition-2';
}

// סריקת כל שמות קובצי התמונות המוגדרים בתוך שלב ב-stages.json
function extractImageUrlsFromObject(node, collectedSet) {
  if (!node) return;

  if (typeof node === 'string') {
    const trimmed = node.trim();
    if (IMAGE_FILE_PATTERN.test(trimmed)) {
      const fileName = trimmed.split('/').pop();
      const resolvedUrl = bundledAssetsByFileName[fileName];
      if (resolvedUrl) {
        collectedSet.add(resolvedUrl);
      }
    }
    return;
  }

  if (Array.isArray(node)) {
    node.forEach((item) => extractImageUrlsFromObject(item, collectedSet));
    return;
  }

  if (typeof node === 'object') {
    Object.values(node).forEach((value) =>
      extractImageUrlsFromObject(value, collectedSet)
    );
  }
}

// איסוף הנכסים של שלב בודד
function collectAssetsForPage(page, urls) {
  const bgKey = page?.background;
  if (bgKey && backgroundMap[bgKey]) {
    urls.add(backgroundMap[bgKey]);
  }
  if (bgKey && CHARACTER_OVERLAY_BACKGROUNDS.includes(bgKey)) {
    urls.add(characterImg);
  }
  if (bgKey === 'driving' || page?.primaryComponent?.type === 'DrivingScreen') {
    urls.add(roadBg);
    urls.add(dashboardFrame);
    urls.add(steeringWheel);
  }
  if (page?.primaryComponent?.type === 'BookendScreen') {
    urls.add(bgBookend);
    urls.add(idfLogos);
  }

  extractImageUrlsFromObject(page?.primaryComponent, urls);
  extractImageUrlsFromObject(page?.secondaryComponent, urls);
}

// נכסים משותפים: כל תמונה באפליקציה שלא שייכת לשום שלב ספציפי ב-stages.json
// (מסגרת הטאבלט, אייקונים, כפתורים, תמונות מ-CSS וכו'). נטענים פעם אחת בטעינה הראשונית.
let sharedAssetsCache = null;
function getSharedAssetUrls(pages) {
  if (sharedAssetsCache) return sharedAssetsCache;

  const stageSpecific = new Set();
  pages.forEach((page) => collectAssetsForPage(page, stageSpecific));
  stageSpecific.add(bgBookend);
  stageSpecific.add(idfLogos);

  sharedAssetsCache = ALL_BUNDLED_ASSET_URLS.filter(
    (url) => !stageSpecific.has(url)
  );
  return sharedAssetsCache;
}

// איסוף כל הנכסים לטעינה מוקדמת עבור מקטע שלבים ספציפי
function collectAssetsForSegment(pages, loadingStage) {
  const urls = new Set();

  const firstTransitionIdx = pages.findIndex(
    (page, idx) => getStageNumber(page, idx) === FIRST_TRANSITION_STAGE
  );
  const secondTransitionIdx = pages.findIndex(
    (page, idx) => getStageNumber(page, idx) === SECOND_TRANSITION_STAGE
  );

  let startIndex = 0;
  let endIndex = pages.length - 1;

  if (loadingStage === 'initial') {
    startIndex = 0;
    endIndex = firstTransitionIdx !== -1 ? firstTransitionIdx : pages.length - 1;
    urls.add(bgBookend);
    urls.add(idfLogos);
    getSharedAssetUrls(pages).forEach((url) => urls.add(url));
  } else if (loadingStage === 'transition-1') {
    startIndex = firstTransitionIdx !== -1 ? firstTransitionIdx + 1 : 0;
    endIndex =
      secondTransitionIdx !== -1 ? secondTransitionIdx : pages.length - 1;
  } else if (loadingStage === 'transition-2') {
    startIndex = secondTransitionIdx !== -1 ? secondTransitionIdx + 1 : 0;
    endIndex = pages.length - 1;
    urls.add(bgBookend);
    urls.add(idfLogos);
  }

  pages
    .slice(Math.max(0, startIndex), Math.max(0, endIndex + 1))
    .forEach((page) => collectAssetsForPage(page, urls));

  return Array.from(urls);
}

// טעינה ופענוח של תמונה. מחזיר true רק כשהתמונה נטענה בהצלחה.
function preloadSingleImage(url) {
  // כבר נטענה ופוענחה קודם - אין צורך לחזור על זה
  if (retainedImages.has(url)) {
    return Promise.resolve(true);
  }

  return new Promise((resolve) => {
    const img = new Image();
    let isFinished = false;

    const finish = async (success) => {
      if (isFinished) return;
      isFinished = true;
      clearTimeout(timeoutId);

      if (!success || img.naturalWidth === 0) {
        resolve(false);
        return;
      }

      if (typeof img.decode === 'function') {
        try {
          await img.decode();
        } catch {
          resolve(false);
          return;
        }
      }

      // שומרים את האלמנט בחיים כדי שהתמונה המפוענחת לא תשתחרר מהזיכרון
      retainedImages.set(url, img);
      resolve(true);
    };

    const timeoutId = setTimeout(
      () => finish(false),
      IMAGE_LOAD_TIMEOUT_MS
    );

    img.decoding = 'async';
    img.onload = () => finish(true);
    img.onerror = () => finish(false);
    img.src = url;

    // תמונה יכולה להיטען מה-cache לפני רישום אירועי הטעינה.
    if (img.complete) {
      finish(img.naturalWidth > 0);
    }
  });
}

const loadSavedProgress = (totalPages) => {
  try {
    const raw = sessionStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;

    const safeCurrentStep =
      typeof parsed.currentStep === 'number' &&
      parsed.currentStep >= 0 &&
      parsed.currentStep <= totalPages
        ? parsed.currentStep
        : 0;

    return {
      currentStep: safeCurrentStep,
      visitedSteps: Array.isArray(parsed.visitedSteps)
        ? parsed.visitedSteps
        : [safeCurrentStep],
      completedSteps: Array.isArray(parsed.completedSteps)
        ? parsed.completedSteps
        : [],
      maxUnlockedStep:
        typeof parsed.maxUnlockedStep === 'number'
          ? parsed.maxUnlockedStep
          : safeCurrentStep,
      isDoorsScreenOpen: Boolean(parsed.isDoorsScreenOpen),
      activeDoorStage: parsed.activeDoorStage ?? null,
      checklistProgress:
        parsed.checklistProgress && typeof parsed.checklistProgress === 'object'
          ? parsed.checklistProgress
          : {},
      checklistStartedSteps: Array.isArray(parsed.checklistStartedSteps)
        ? parsed.checklistStartedSteps
        : [],
      parkingProgress:
        parsed.parkingProgress && typeof parsed.parkingProgress === 'object'
          ? parsed.parkingProgress
          : {},
      stepProgress:
        parsed.stepProgress && typeof parsed.stepProgress === 'object'
          ? parsed.stepProgress
          : {},
    };
  } catch {
    return null;
  }
};

// ==========================================
// קומפוננטת מערכת ראשית
// ==========================================

export default function System() {
  const pages = Array.isArray(stages.pages) ? stages.pages : [];
  const initialSaved = useMemo(
    () => loadSavedProgress(pages.length),
    [pages.length]
  );

  // בדיקה האם הלומדה נפתחה בטלפון נייד
  const [isMobilePhone, setIsMobilePhone] = useState(() =>
    checkIsMobilePhone()
  );

  // גודל חלון נוכחי לחישוב רספונסיבי מדויק של הדמות מול בועת הדיבור
  const [viewportSize, setViewportSize] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1440,
    height: typeof window !== 'undefined' ? window.innerHeight : 1024,
  }));

  useLayoutEffect(() => {
    const handleResize = () => {
      setViewportSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
      setIsMobilePhone(checkIsMobilePhone());
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  // ניווט והתקדמות
  const [currentStep, setCurrentStep] = useState(
    () => initialSaved?.currentStep ?? 0
  );
  const [visitedSteps, setVisitedSteps] = useState(
    () => initialSaved?.visitedSteps ?? [0]
  );
  const [completedSteps, setCompletedSteps] = useState(
    () => initialSaved?.completedSteps ?? []
  );
  const [maxUnlockedStep, setMaxUnlockedStep] = useState(
    () => initialSaved?.maxUnlockedStep ?? 0
  );
  const [continueSignal, setContinueSignal] = useState(0);

  // חלוניות צפות (לא יכולות להיות פתוחות בו-זמנית)
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [isLevelsOpen, setIsLevelsOpen] = useState(false);

  // מסכי טעינה ומעבר אמיתיים ('initial' | 'transition-1' | 'transition-2' | null)
  const [loadingStage, setLoadingStage] = useState(() =>
    initialSaved
      ? getLoadingStageForStep(pages, initialSaved.currentStep)
      : 'initial'
  );
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [loadingError, setLoadingError] = useState(null);
  const [loadingAttempt, setLoadingAttempt] = useState(0);
  const [pendingStep, setPendingStep] = useState(null);

  // מסדרון הדלתות (מופיע בין שלב 23 לשלב 24, וכולל את שלבים 24-27)
  const [isDoorsScreenOpen, setIsDoorsScreenOpen] = useState(
    () => initialSaved?.isDoorsScreenOpen ?? false
  );
  const [activeDoorStage, setActiveDoorStage] = useState(
    () => initialSaved?.activeDoorStage ?? null
  );

  // מצבים פנימיים של שלבים ספציפיים
  const [checklistProgress, setChecklistProgress] = useState(
    () => initialSaved?.checklistProgress ?? {}
  );
  const [checklistStartedSteps, setChecklistStartedSteps] = useState(
    () => initialSaved?.checklistStartedSteps ?? []
  );
  const [parkingProgress, setParkingProgress] = useState(
    () => initialSaved?.parkingProgress ?? {}
  );
  const [stepProgress, setStepProgress] = useState(
    () => initialSaved?.stepProgress ?? {}
  );
  const [isDepositsScreenOpen, setIsDepositsScreenOpen] = useState(false);

  // שמירת כל התקדמות המשתמש ב-sessionStorage
  useEffect(() => {
    try {
      sessionStorage.setItem(
        PROGRESS_STORAGE_KEY,
        JSON.stringify({
          currentStep,
          visitedSteps,
          completedSteps,
          maxUnlockedStep,
          isDoorsScreenOpen,
          activeDoorStage,
          checklistProgress,
          checklistStartedSteps,
          parkingProgress,
          stepProgress,
        })
      );
    } catch (error) {
      console.warn('Could not save lomda progress', error);
    }
  }, [
    currentStep,
    visitedSteps,
    completedSteps,
    maxUnlockedStep,
    isDoorsScreenOpen,
    activeDoorStage,
    checklistProgress,
    checklistStartedSteps,
    parkingProgress,
    stepProgress,
  ]);

  // איפוס מצב מסך הפיקדונות רק בעזיבה לשלב שאינו מסך פיקדונות
  useEffect(() => {
    if (pages[currentStep]?.primaryComponent?.type !== 'DepositsBtn') {
      setIsDepositsScreenOpen(false);
    }
  }, [currentStep, pages]);

  // רישום אוטומטי של כל שלב שהמשתמש נכנס אליו
  useEffect(() => {
    if (isDoorsScreenOpen) return;
    setVisitedSteps((prev) =>
      prev.includes(currentStep) ? prev : [...prev, currentStep]
    );
  }, [currentStep, isDoorsScreenOpen]);

  // ניהול פתיחה/סגירה בלעדית של About ו-Levels
  const handleToggleAbout = useCallback(() => {
    setIsAboutOpen((prev) => {
      const nextState = !prev;
      if (nextState) {
        setIsLevelsOpen(false);
      }
      return nextState;
    });
  }, []);

  const handleCloseAbout = useCallback(() => {
    setIsAboutOpen(false);
  }, []);

  const handleToggleLevels = useCallback(() => {
    setIsLevelsOpen((prev) => {
      const nextState = !prev;
      if (nextState) {
        setIsAboutOpen(false);
      }
      return nextState;
    });
  }, []);

  const handleCloseLevels = useCallback(() => {
    setIsLevelsOpen(false);
  }, []);

  const closeFloatingPanels = useCallback(() => {
    setIsAboutOpen(false);
    setIsLevelsOpen(false);
  }, []);

  // אינדקסים של מסדרון הדלתות
  const doorsEntryIndex = useMemo(
    () =>
      pages.findIndex(
        (page, idx) => getStageNumber(page, idx) === DOORS_ENTRY_STAGE
      ),
    [pages]
  );

  const doorsExitIndex = useMemo(
    () =>
      pages.findIndex(
        (page, idx) => getStageNumber(page, idx) === DOORS_EXIT_STAGE
      ),
    [pages]
  );

  // סטטוס השלמת כל דלת (שלבים 24-27)
  const completedDoorStages = useMemo(() => {
    return DOOR_STAGES.reduce((acc, stageNum) => {
      const stageIdx = pages.findIndex(
        (page, idx) => getStageNumber(page, idx) === stageNum
      );
      acc[stageNum] = stageIdx !== -1 && completedSteps.includes(stageIdx);
      return acc;
    }, {});
  }, [pages, completedSteps]);

  const allDoorStagesCompleted = DOOR_STAGES.every(
    (stageNum) => completedDoorStages[stageNum]
  );

  // נתוני השלב הנוכחי
  const stepData = pages[currentStep];
  const isEndScreen = !stepData;
  const activeStageNumber = getStageNumber(stepData, currentStep);
  const currentBackgroundKey = !isEndScreen ? stepData?.background : null;
  const primaryData = stepData?.primaryComponent;
  const secondaryData = stepData?.secondaryComponent;
  const PrimaryComponent = componentMap[primaryData?.type];

  // זיהוי סוג השלב
  const isBookend = isEndScreen || primaryData?.type === 'BookendScreen';
  const isDoorRoomStep = activeDoorStage !== null;
  const isCompleted = completedSteps.includes(currentStep);

  const isDrivingStep =
    primaryData?.type === 'DrivingScreen' && activeStageNumber === 22;
  const isDrivingDestinationReached =
    isDrivingStep &&
    (isCompleted || Boolean(stepProgress[currentStep]?.isDestinationReached));

  const showDrivingBackground =
    !isEndScreen &&
    !isDoorsScreenOpen &&
    currentBackgroundKey === 'driving' &&
    primaryData?.type !== 'DrivingScreen';

  const isPrimarySpeechBubble = primaryData?.type === 'SpeechBubble';
  const primarySpeechHasTyping = primaryData?.props?.typeAnimation !== false;

  const isChecklistStep = primaryData?.type === 'ChecklistScreen';
  const checklistItems = primaryData?.props?.items || stepData?.items || [];
  const checklistCheckedItems = checklistProgress[currentStep] || {};
  const checklistHasInteracted = checklistStartedSteps.includes(currentStep);

  const tabletSubType =
    primaryData?.props?.type || primaryData?.props?.tabletType;
  const isTabletStep = primaryData?.type === 'Tablet';
  const isWhatsAppStep = isTabletStep && tabletSubType === 'WhatsAppChat';
  const isPrisonerWhatsAppStep =
    isWhatsAppStep && Number(primaryData?.props?.part) === 2;
  const isLocationMapStep = isTabletStep && tabletSubType === 'LocationMap';
  const isQuizStep = isTabletStep && tabletSubType === 'QuizScreen';

  const isParkingStep = primaryData?.type === 'ParkingButton';
  const currentParkingState = parkingProgress[currentStep] || {};
  const isParkingInteracted =
    Boolean(currentParkingState.hasInteracted) ||
    Boolean(currentParkingState.isLockModalOpen) ||
    Boolean(currentParkingState.isGateOpened);
  const isParkingModalOpen =
    isParkingStep &&
    (Boolean(currentParkingState.isLockModalOpen) ||
      Boolean(currentParkingState.activeVehicleId));
  const isParkingScreenOpen =
    isParkingStep &&
    (Boolean(currentParkingState.isGateOpened) || isCompleted);

  // הצגת הדמות ברקעים 3 ו-5 (מוסתרת כאשר ParkingScreen פתוח או כשנפתח המנעול בחניה)
  const showCharacterOverlay =
    !isEndScreen &&
    !isDoorsScreenOpen &&
    CHARACTER_OVERLAY_BACKGROUNDS.includes(currentBackgroundKey) &&
    !(isParkingStep && (isParkingScreenOpen || isParkingModalOpen));

  // חישוב מיקום וגודל הדמות עבור רקעים 3 ו-5 (מוגדלת יותר ברקע 3 בלבד)
  const characterOverlayStyle = useMemo(() => {
    if (!showCharacterOverlay) return undefined;

    const { width: vw, height: vh } = viewportSize;
    const tailTarget = extractStageTailTarget(stepData);
    const isBg3 = currentBackgroundKey === 'bg-3';

    const heightRatio = isBg3 ? 0.86 : 0.75;
    const maxWidthRatio = isBg3 ? 0.5 : 0.44;
    const charHeight = Math.min(vh * heightRatio, vw * maxWidthRatio);
    const charWidth = charHeight * (341 / 850);

    const targetX = tailTarget
      ? parseCoordinateX(tailTarget.x, vw)
      : vw * 0.25;
    const targetY = tailTarget
      ? resolveCalibratedTailY(tailTarget.y, vw, vh)
      : (getCalibratedTailYPercent(28, vw, vh) / 100) * vh;

    const mouthGapX = Math.max(12, Math.round(vw * 0.012));
    const mouthGapY = Math.round(vh * 0.004);

    const rawLeft = targetX - mouthGapX - charWidth * CHARACTER_MOUTH_ANCHOR.x;
    const rawTop = targetY - mouthGapY - charHeight * CHARACTER_MOUTH_ANCHOR.y;

    const minTop = isBg3 ? vh * 0.02 : vh * 0.04;
    const clampedLeft = Math.max(
      -charWidth * 0.12,
      Math.min(vw - charWidth * 0.88, rawLeft)
    );
    const clampedTop = Math.max(
      minTop,
      Math.min(vh - charHeight * 0.92, rawTop)
    );

    return {
      left: `${Math.round(clampedLeft)}px`,
      top: `${Math.round(clampedTop)}px`,
      height: `${Math.round(charHeight)}px`,
      width: `${Math.round(charWidth)}px`,
    };
  }, [showCharacterOverlay, viewportSize, stepData, currentBackgroundKey]);

  // ניסיון חוזר לטעינת המקטע הנוכחי במקרה של קובץ שלא נטען.
  const handleRetryLoading = useCallback(() => {
    setLoadingError(null);
    setLoadingAttempt((previous) => previous + 1);
  }, []);

  // מאפשר להמשיך גם אם קובץ מסוים לא נטען לאחר ניסיון חוזר.
  const handleContinueAfterLoadError = useCallback(() => {
    if (loadingStage !== 'initial' && pendingStep !== null) {
      setMaxUnlockedStep((previous) => Math.max(previous, pendingStep));
      setCurrentStep(pendingStep);
      setContinueSignal(0);
      setPendingStep(null);
    }

    setLoadingError(null);
    setLoadingProgress(100);
    setLoadingStage(null);
  }, [loadingStage, pendingStep]);

  // ==========================================
  // טעינה מוקדמת אמיתית + מינימום 3 שניות במצב הרכב
  // ==========================================

  useEffect(() => {
    if (!loadingStage || isMobilePhone) return undefined;

    let isCancelled = false;
    let holdTimer = null;

    const loadStartTime = Date.now();
    const isVehicleTransition = loadingStage !== 'initial';

    setLoadingProgress(0);
    setLoadingError(null);

    const imageUrls = collectAssetsForSegment(pages, loadingStage);
    const includeFonts =
      loadingStage === 'initial' && Boolean(document.fonts?.ready);

    const totalTasks = imageUrls.length + (includeFonts ? 1 : 0);
    let completedTasks = 0;
    const failedAssets = [];

    const finishLoading = () => {
      if (isCancelled) return;

      const elapsed = Date.now() - loadStartTime;
      const holdDuration = isVehicleTransition
        ? Math.max(
            Math.max(0, VEHICLE_MIN_DISPLAY_MS - elapsed),
            VEHICLE_POST_LOAD_HOLD_MS
          )
        : INITIAL_POST_LOAD_HOLD_MS;

      setLoadingProgress(100);

      holdTimer = setTimeout(() => {
        if (isCancelled) return;

        if (isVehicleTransition && pendingStep !== null) {
          setMaxUnlockedStep((previous) => Math.max(previous, pendingStep));
          setCurrentStep(pendingStep);
          setContinueSignal(0);
          setPendingStep(null);
        }

        setLoadingStage(null);
      }, holdDuration);
    };

    const reportTaskDone = (success, assetName) => {
      if (isCancelled) return;

      if (!success) {
        failedAssets.push(assetName);
      }

      completedTasks += 1;

      const nextPercent =
        totalTasks > 0
          ? Math.min(99, Math.round((completedTasks / totalTasks) * 99))
          : 99;

      setLoadingProgress(nextPercent);

      if (completedTasks !== totalTasks) return;

      if (failedAssets.length > 0) {
        console.error('Some learning assets could not be loaded:', failedAssets);
        setLoadingError({
          count: failedAssets.length,
          assets: failedAssets,
        });
        return;
      }

      finishLoading();
    };

    if (totalTasks === 0) {
      finishLoading();

      return () => {
        isCancelled = true;
        clearTimeout(holdTimer);
      };
    }

    if (includeFonts) {
      const fontTimeout = new Promise((resolve) => {
        setTimeout(() => resolve(false), IMAGE_LOAD_TIMEOUT_MS);
      });

      Promise.race([
        document.fonts.ready.then(
          () => true,
          () => false
        ),
        fontTimeout,
      ]).then((success) => {
        reportTaskDone(success, 'document fonts');
      });
    }

    imageUrls.forEach((url) => {
      preloadSingleImage(url).then((success) => {
        reportTaskDone(success, url);
      });
    });

    return () => {
      isCancelled = true;
      clearTimeout(holdTimer);
    };
  }, [loadingStage, isMobilePhone, pages, pendingStep, loadingAttempt]);

  // ==========================================
  // פעולות השלמה וניווט
  // ==========================================

  const markStepCompleted = useCallback((stepIndex) => {
    setCompletedSteps((prev) =>
      prev.includes(stepIndex) ? prev : [...prev, stepIndex]
    );
  }, []);

  const handleComplete = useCallback(() => {
    markStepCompleted(currentStep);
  }, [currentStep, markStepCompleted]);

  const handleSaveStepState = useCallback(
    (updater) => {
      setStepProgress((prev) => {
        const current = prev[currentStep] || {};
        const nextState =
          typeof updater === 'function' ? updater(current) : updater;
        return {
          ...prev,
          [currentStep]: nextState,
        };
      });
    },
    [currentStep]
  );

  const handleDrivingComplete = useCallback(() => {
    handleSaveStepState((prev) => ({
      ...prev,
      isDestinationReached: true,
    }));
    markStepCompleted(currentStep);
  }, [currentStep, handleSaveStepState, markStepCompleted]);

  const handleChecklistProgress = useCallback(
    (newState) => {
      setChecklistProgress((prev) => ({
        ...prev,
        [currentStep]: newState,
      }));
    },
    [currentStep]
  );

  const handleChecklistInteractionStart = useCallback(() => {
    setChecklistStartedSteps((prev) =>
      prev.includes(currentStep) ? prev : [...prev, currentStep]
    );
  }, [currentStep]);

  const handleParkingStateChange = useCallback(
    (updater) => {
      setParkingProgress((prev) => {
        const current = prev[currentStep] || {};
        const nextState =
          typeof updater === 'function' ? updater(current) : updater;
        return {
          ...prev,
          [currentStep]: nextState,
        };
      });
    },
    [currentStep]
  );

  // כניסה לחדר (24-27) מתוך מסדרון הדלתות
  const handleEnterDoorStage = useCallback(
    (stageNumber) => {
      const targetIndex = pages.findIndex(
        (page, idx) => getStageNumber(page, idx) === stageNumber
      );

      if (targetIndex === -1) {
        console.error(`Stage ${stageNumber} was not found in stages.json`);
        return;
      }

      if (stageNumber === 25 && !completedDoorStages[24]) return;
      if (
        stageNumber === 27 &&
        !(
          completedDoorStages[24] &&
          completedDoorStages[25] &&
          completedDoorStages[26]
        )
      ) {
        return;
      }

      setIsDoorsScreenOpen(false);
      setActiveDoorStage(stageNumber);
      setCurrentStep(targetIndex);
      setContinueSignal(0);
      closeFloatingPanels();
    },
    [pages, completedDoorStages, closeFloatingPanels]
  );

  // חזרה למסדרון הדלתות
  const handleReturnToDoors = useCallback(() => {
    setActiveDoorStage(null);
    setIsDoorsScreenOpen(true);
    if (doorsEntryIndex !== -1) {
      setCurrentStep(doorsEntryIndex);
    }
    setContinueSignal(0);
    closeFloatingPanels();
  }, [doorsEntryIndex, closeFloatingPanels]);

  // יציאה ממסדרון הדלתות לאחר השלמת כל החדרים אל שלב הסיום (28)
  const handleLeaveDoors = useCallback(() => {
    if (!allDoorStagesCompleted) return;

    const targetIndex =
      doorsExitIndex !== -1 ? doorsExitIndex : pages.length - 1;

    setIsDoorsScreenOpen(false);
    setActiveDoorStage(null);
    setMaxUnlockedStep((prev) => Math.max(prev, targetIndex));
    setCurrentStep(targetIndex);
    setContinueSignal(0);
    closeFloatingPanels();
  }, [allDoorStagesCompleted, doorsExitIndex, pages.length, closeFloatingPanels]);

  // מעבר לשלב הבא
  const handleNextStep = useCallback(() => {
    markStepCompleted(currentStep);

    if (activeDoorStage !== null) {
      handleReturnToDoors();
      return;
    }

    if (isDoorsScreenOpen) {
      handleLeaveDoors();
      return;
    }

    if (activeStageNumber === DOORS_ENTRY_STAGE) {
      setIsDoorsScreenOpen(true);
      setMaxUnlockedStep((prev) => Math.max(prev, currentStep));
      setContinueSignal(0);
      closeFloatingPanels();
      return;
    }

    const nextStep = currentStep + 1;

    if (nextStep >= pages.length) {
      setCurrentStep(nextStep);
      return;
    }

    if (TRANSITION_STAGES.includes(activeStageNumber)) {
      const nextTransitionStage =
        activeStageNumber === FIRST_TRANSITION_STAGE
          ? 'transition-1'
          : 'transition-2';

      setPendingStep(nextStep);
      setLoadingStage(nextTransitionStage);
      return;
    }

    setMaxUnlockedStep((prev) => Math.max(prev, nextStep));
    setCurrentStep(nextStep);
    setContinueSignal(0);
  }, [
    currentStep,
    activeDoorStage,
    isDoorsScreenOpen,
    activeStageNumber,
    pages.length,
    markStepCompleted,
    handleReturnToDoors,
    handleLeaveDoors,
    closeFloatingPanels,
  ]);

  // חזרה לשלב הקודם
  const handlePreviousStep = useCallback(() => {
    if (activeDoorStage !== null) {
      handleReturnToDoors();
      return;
    }

    if (isDoorsScreenOpen) {
      setIsDoorsScreenOpen(false);
      if (doorsEntryIndex !== -1) {
        setCurrentStep(doorsEntryIndex);
      }
      setContinueSignal(0);
      return;
    }

    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
      setContinueSignal(0);
    }
  }, [
    currentStep,
    activeDoorStage,
    isDoorsScreenOpen,
    doorsEntryIndex,
    handleReturnToDoors,
  ]);

  // בחירת שלב ממפת השלבים
  const handleSelectStep = useCallback(
    (stepIndex) => {
      if (!visitedSteps.includes(stepIndex)) return;

      const targetStageNum = getStageNumber(pages[stepIndex], stepIndex);
      if (DOOR_STAGES.includes(targetStageNum)) {
        setIsDoorsScreenOpen(false);
        setActiveDoorStage(targetStageNum);
      } else {
        setIsDoorsScreenOpen(false);
        setActiveDoorStage(null);
      }

      setCurrentStep(stepIndex);
      setContinueSignal(0);
      closeFloatingPanels();
    },
    [visitedSteps, pages, closeFloatingPanels]
  );

  // איפוס מלא של הלומדה
  const handleRestart = useCallback(() => {
    setCurrentStep(0);
    setVisitedSteps([0]);
    setCompletedSteps([]);
    setMaxUnlockedStep(0);
    setContinueSignal(0);

    setChecklistProgress({});
    setChecklistStartedSteps([]);
    setParkingProgress({});
    setStepProgress({});

    try {
      sessionStorage.removeItem(PROGRESS_STORAGE_KEY);
      Object.keys(sessionStorage).forEach((key) => {
        if (key.startsWith('deposits-')) {
          sessionStorage.removeItem(key);
        }
      });
    } catch {
      // התעלמות משגיאת אחסון במידה ואינו זמין
    }

    setIsDepositsScreenOpen(false);
    closeFloatingPanels();
    setIsDoorsScreenOpen(false);
    setActiveDoorStage(null);

    setPendingStep(null);
    setLoadingStage('initial');
  }, [closeFloatingPanels]);

  // לחיצה על כפתור ההמשך הגלובלי
  const handleGlobalContinue = () => {
    if (isDoorsScreenOpen) {
      handleLeaveDoors();
      return;
    }

    if (isLocationMapStep && primaryData?.props?.generalImportantPoint) {
      setContinueSignal((prev) => prev + 1);
      return;
    }

    handleNextStep();
  };

  // ==========================================
  // תצוגת מסך הנחיה לפתיחה במחשב (טלפון נייד)
  // ==========================================

  if (isMobilePhone) {
    return <DesktopOnlyScreen />;
  }

  // ==========================================
  // תצוגת מסך טעינה
  // ==========================================

  if (loadingStage) {
    const loadingErrorMessage = loadingError
      ? `לא הצלחנו לטעון ${loadingError.count} קבצים. אפשר לנסות שוב או להמשיך בלעדיהם.`
      : null;

    return (
      <LoadingScreen
        stage={loadingStage}
        progress={loadingProgress}
        errorMessage={loadingErrorMessage}
        onRetry={handleRetryLoading}
        onContinue={handleContinueAfterLoadError}
      />
    );
  }

  // ==========================================
  // תנאי תצוגה לפקדים גלובליים
  // ==========================================

  const showLevelsBtn = currentStep > 0;
  const showReturnBtn = !isBookend && (currentStep > 0 || isDoorsScreenOpen);

  const showGlobalContinue = isDoorsScreenOpen
    ? allDoorStagesCompleted
    : (isCompleted || (isPrimarySpeechBubble && !primarySpeechHasTyping)) &&
      (!isWhatsAppStep || isPrisonerWhatsAppStep) &&
      !isQuizStep &&
      !isBookend &&
      !isParkingModalOpen;

  const showSecondarySpeechBubble =
    !isDoorsScreenOpen &&
    !isDrivingStep &&
    secondaryData?.type === 'SpeechBubble' &&
    !(isChecklistStep && checklistHasInteracted) &&
    (!isDepositsScreenOpen || primaryData?.type !== 'DepositsBtn') &&
    !(isParkingStep && isParkingInteracted);

  const backgroundStyle =
    !isEndScreen && currentBackgroundKey && backgroundMap[currentBackgroundKey]
      ? { backgroundImage: `url(${backgroundMap[currentBackgroundKey]})` }
      : undefined;

  const containerClasses = [
    'system-container',
    currentBackgroundKey ? `is-${currentBackgroundKey}` : '',
  ]
    .filter(Boolean)
    .join(' ');

  // ==========================================
  // רינדור המסך
  // ==========================================

  return (
    <div className={containerClasses} style={backgroundStyle}>
      {/* רקע רכב וכביש נוסע (לשלבים עם "background": "driving" כמו שלב 23) */}
      {showDrivingBackground && (
        <DrivingBackground
          isBackground={true}
          interactiveWheel={false}
          dashboardText=""
        />
      )}

      {/* דמות על גבי הרקע בשלבים עם bg-3 או bg-5 */}
      {showCharacterOverlay && (
        <img
          src={characterImg}
          alt=""
          aria-hidden="true"
          className="system-stage-character"
          style={characterOverlayStyle}
        />
      )}

      {/* סרגל עליון ימני: About ראשון מימין ו-LevelsBtn משמאלו */}
      <div className="system-top-right-controls">
        <About
          currentStep={isEndScreen ? pages.length : currentStep}
          totalSteps={pages.length}
          isOpen={isAboutOpen}
          onToggle={handleToggleAbout}
          onClose={handleCloseAbout}
        />

        {showLevelsBtn && (
          <LevelsBtn isOpen={isLevelsOpen} onClick={handleToggleLevels} />
        )}
      </div>

      {/* כפתור חזור */}
      {showReturnBtn && <ReturnBtn onClick={handlePreviousStep} />}

      {/* חלונית מפת השלבים */}
      {showLevelsBtn && (
        <Levels
          steps={pages}
          currentStep={isDoorsScreenOpen ? null : currentStep}
          visitedSteps={visitedSteps}
          onSelectStep={handleSelectStep}
          isOpen={isLevelsOpen}
          onClose={handleCloseLevels}
        />
      )}

      {/* מסך סיום במקרה של חריגה מאורך המערך */}
      {isEndScreen && (
        <BookendScreen isStart={false} onRestart={handleRestart} />
      )}

      {/* מסדרון הדלתות */}
      {!isEndScreen && isDoorsScreenOpen && (
        <DoorsScreen
          completedStages={completedDoorStages}
          onEnterStage={handleEnterDoorStage}
          onComplete={handleLeaveDoors}
        />
      )}

      {/* קומפוננטה ראשית של שלב רגיל */}
      {!isEndScreen && !isDoorsScreenOpen && PrimaryComponent && (
        <PrimaryComponent
          key={
            primaryData?.type === 'FlipCards' ||
            primaryData?.type === 'WriteboardScreen' ||
            isDoorRoomStep
              ? currentStep
              : undefined
          }
          {...(primaryData.props || {})}
          step={activeStageNumber}
          currentStep={currentStep}
          isCompleted={isCompleted}
          savedStepState={stepProgress[currentStep]}
          onSaveStepState={handleSaveStepState}
          onComplete={isDrivingStep ? handleDrivingComplete : handleComplete}
          onNext={handleNextStep}
          onRestart={handleRestart}
          continueSignal={continueSignal}
          {...(primaryData?.type === 'DepositsBtn'
            ? { onScreenOpenChange: setIsDepositsScreenOpen }
            : {})}
          {...(isChecklistStep
            ? {
                items: checklistItems,
                checkedItems: checklistCheckedItems,
                onCheckedItemsChange: handleChecklistProgress,
                hasInteracted: checklistHasInteracted,
                onInteractionStart: handleChecklistInteractionStart,
              }
            : {})}
          {...(isParkingStep
            ? {
                parkingState: currentParkingState,
                onParkingStateChange: handleParkingStateChange,
              }
            : {})}
        />
      )}

      {/* הודעת חיווי במידה וקומפוננטה חסרה */}
      {!isEndScreen && !isDoorsScreenOpen && !PrimaryComponent && (
        <div className="system-missing-component">
          <h2>הקומפוננטה עדיין לא מחוברת</h2>
          <p>{primaryData?.type || 'לא הוגדרה קומפוננטה'}</p>
          <p>שלב מספר: {currentStep}</p>
        </div>
      )}

      {/* בועת דיבור משנית */}
      {!isEndScreen && !isDoorsScreenOpen && showSecondarySpeechBubble && (
        <SpeechBubble
          {...(secondaryData.props || {})}
          step={activeStageNumber}
          zIndex={secondaryData.props?.zIndex ?? 600}
          text={
            isDrivingStep
              ? isDrivingDestinationReached
                ? 'בשביל לחזור על מה שעברנו משוך את ההגה שמאלה'
                : 'משוך את ההגה ימינה בשביל להמשיך'
              : secondaryData.props?.text
          }
          typeAnimation={false}
          isCompleted={isCompleted}
        />
      )}

      {/* כפתור המשך גלובלי */}
      {!isEndScreen && showGlobalContinue && (
        <ContinueBtn onClick={handleGlobalContinue} />
      )}
    </div>
  );
}