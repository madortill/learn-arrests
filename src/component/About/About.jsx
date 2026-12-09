import React, { useState, useEffect, useRef, useCallback } from 'react';
import idfLogos from '../../assets/idf-logos.png';
import developerAvatar from '../../assets/developer-avatar.png';
import mapalRope from '../../assets/mapalRope.png';
import './About.css';

const About = ({
  currentStep = 0,
  totalSteps = 29,
  isOpen: controlledIsOpen,
  onToggle,
  onClose,
}) => {
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const wrapperRef = useRef(null);

  const isControlled = controlledIsOpen !== undefined;
  const isOpen = isControlled ? controlledIsOpen : internalIsOpen;

  const toggleAbout = () => {
    if (onToggle) {
      onToggle();
    }
    if (!isControlled) {
      setInternalIsOpen((prev) => !prev);
    }
  };

  const closeAbout = useCallback(() => {
    if (onClose) {
      onClose();
    }
    if (!isControlled) {
      setInternalIsOpen(false);
    }
  }, [isControlled, onClose]);

  // סגירה בלחיצה מחוץ לקומפוננטה או במקש Escape
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        closeAbout();
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        closeAbout();
      }
    };

    document.addEventListener('pointerdown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, closeAbout]);

  // הלוגו יופיע בכל השלבים חוץ מהראשון (0) והאחרון (אינדקס אחרון במערך או 28)
  const numericStep = Number(currentStep);
  const lastStepIndex = Math.max(0, Number(totalSteps) - 1);

  const isFirstOrLastStep =
    numericStep <= 0 ||
    numericStep >= lastStepIndex ||
    numericStep === 28;

  const shouldShowLogos = !isFirstOrLastStep;

  // מידות קבועות של ה-viewBox לשמירה על יחס קבוע של השקע והפינות בכל רזולוציה
  const svgHeight = shouldShowLogos ? 840 : 720;
  const bottomArcStartY = svgHeight - 150;
  const cardPath = `
    M 150 0
    L 215 0
    A 85 85 0 0 0 300 85
    L 300 ${bottomArcStartY}
    A 150 150 0 0 1 0 ${bottomArcStartY}
    L 0 150
    A 150 150 0 0 1 150 0
    Z
  `;

  return (
    <div className="about-wrapper" ref={wrapperRef}>
      <button
        type="button"
        className={`info-coin-btn ${isOpen ? 'open' : ''}`}
        onClick={toggleAbout}
        aria-expanded={isOpen}
        aria-label="מידע אודות הלומדה"
      >
        i
      </button>

      <div
        className={`about-dropdown ${isOpen ? 'open' : ''} ${
          shouldShowLogos ? 'with-logos' : 'no-logos'
        }`}
        aria-hidden={!isOpen}
      >
        {/* רקע הכרטיסייה עם השקע הקבוע סביב כפתור ה-i */}
        <svg
          className="about-card-bg"
          viewBox={`-3 -3 306 ${svgHeight + 6}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d={cardPath}
            fill="#472C89"
            stroke="#FFFFFF"
            strokeWidth="2"
          />
        </svg>

        {/* שרוך מפל בצד שמאל */}
        <img
          src={mapalRope}
          alt=""
          aria-hidden="true"
          className="about-mapal-rope"
          draggable="false"
        />

        {/* תוכן הכרטיסייה */}
        <div className="about-content">
          {/* מפתחת ראשית + איור חיילת */}
          <section className="about-section about-developer-section">
            <h3 className="about-heading">מפתחת ראשית:</h3>
            <div className="about-developer-row">
              <div className="about-developer-name">
                <span>יעלה</span>
                <span>בלושטיין</span>
              </div>
              <img
                src={developerAvatar}
                alt="איור מפתחת הלומדה"
                className="about-developer-avatar"
                draggable="false"
              />
            </div>
          </section>

          {/* מומחי תוכן */}
          <section className="about-section">
            <h3 className="about-heading">מומחי תוכן:</h3>
            <p className="about-regular-text">דרגה אייל קוברסקי</p>
            {/* <p className="about-regular-text">דרגה יובל שםמשפחה</p> */}
          </section>

          {/* רמ"ד טי"ל */}
          <section className="about-section">
            <h3 className="about-heading">רמ״ד טי״ל:</h3>
            <p className="about-regular-text">רס״ל קטיה מדבדב</p>
          </section>

          {/* גרסה */}
          <section className="about-section">
            <h3 className="about-heading">גרסה:</h3>
            <p className="about-regular-text">דצמבר 2026</p>
          </section>

          {/* פסקת הנצחה - פונט אות חיים */}
          <p className="about-memorial-text">
            בלומדה זו נעשה שימוש בפונט המבוסס על כתב ידה של דורין אטיאס ז״ל שנרצחה ב7 באוקטובר. הפונט נוצר כחלק מפרויקט אות חיים.
          </p>

          {/* לוגואים בתחתית (בכל השלבים חוץ מהראשון והאחרון) */}
          {shouldShowLogos && (
            <div className="about-logos">
              <img
                src={idfLogos}
                alt="סמלי צה״ל ומדור טי״ל"
                className="about-idf-logos-img"
                draggable="false"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default About;