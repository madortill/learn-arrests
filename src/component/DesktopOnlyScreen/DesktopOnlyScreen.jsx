import React from 'react';
import './DesktopOnlyScreen.css';

export default function DesktopOnlyScreen() {
  return (
    <div
      className="desktop-only-screen"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="desktop-only-title"
      aria-describedby="desktop-only-desc"
    >
      <div className="desktop-only-wrapper">
        {/* אלמנט היהלום העליון בהשראת מסך הטעינה */}
        <div className="desktop-only-diamond-stage" aria-hidden="true">
          <div className="desktop-only-line" />
          <div className="desktop-only-diamond-box">
            <svg
              className="desktop-only-diamond-svg"
              viewBox="0 0 160 120"
              xmlns="http://www.w3.org/2000/svg"
            >
              <g className="do-diamond-lines">
                <path
                  className="do-diamond-outline"
                  d="M80 5 L145 42 L80 115 L15 42 Z"
                />
                <path
                  className="do-diamond-facet"
                  d="M15 42 L55 42 L80 5 L105 42 L145 42"
                />
                <path
                  className="do-diamond-facet"
                  d="M15 42 L80 65 L145 42"
                />
                <path
                  className="do-diamond-facet"
                  d="M55 42 L80 115 L80 65"
                />
                <path
                  className="do-diamond-facet"
                  d="M105 42 L80 115"
                />
                <path
                  className="do-diamond-center"
                  d="M80 5 L80 115"
                />
              </g>
            </svg>
          </div>
          <div className="desktop-only-line" />
        </div>

        {/* איור מחשב חמוד ומעבר מטלפון למחשב */}
        <div className="desktop-only-illustration" aria-hidden="true">
          <svg
            className="desktop-only-svg"
            viewBox="0 0 360 210"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* צל רך מתחת למחשב */}
            <ellipse
              cx="195"
              cy="192"
              rx="92"
              ry="10"
              fill="rgba(54, 31, 82, 0.16)"
            />

            {/* קבוצת מסך המחשב */}
            <g className="do-monitor-group">
              {/* רגלית ובסיס */}
              <path
                d="M177 152 L213 152 L220 182 L170 182 Z"
                fill="#cbb6ea"
                stroke="#361f52"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              <rect
                x="148"
                y="180"
                width="94"
                height="10"
                rx="5"
                fill="#ffffff"
                stroke="#361f52"
                strokeWidth="3.5"
              />

              {/* מסגרת חיצונית של המסך */}
              <rect
                x="96"
                y="24"
                width="198"
                height="130"
                rx="18"
                fill="#ffffff"
                stroke="#361f52"
                strokeWidth="4"
              />

              {/* שטח המסך הפנימי */}
              <rect
                x="108"
                y="36"
                width="174"
                height="100"
                rx="11"
                fill="#f4eeff"
                stroke="#361f52"
                strokeWidth="2.5"
              />

              {/* נצנוץ עדין בפינת המסך */}
              <path
                className="do-screen-sparkle"
                d="M256 46 L258.5 52.5 L265 55 L258.5 57.5 L256 64 L253.5 57.5 L247 55 L253.5 52.5 Z"
                fill="#d8b589"
              />

              {/* פרצוף חמוד בתוך מסך המחשב */}
              <g className="do-face-eyes">
                <circle cx="171" cy="79" r="5.5" fill="#361f52" />
                <circle cx="173" cy="77" r="1.8" fill="#ffffff" />

                <circle cx="219" cy="79" r="5.5" fill="#361f52" />
                <circle cx="221" cy="77" r="1.8" fill="#ffffff" />
              </g>

              {/* לחיים ורודות */}
              <ellipse cx="159" cy="90" rx="7" ry="4" fill="#f3a8c7" opacity="0.75" />
              <ellipse cx="231" cy="90" rx="7" ry="4" fill="#f3a8c7" opacity="0.75" />

              {/* חיוך */}
              <path
                d="M185 92 Q195 103 205 92"
                fill="none"
                stroke="#361f52"
                strokeWidth="3.5"
                strokeLinecap="round"
              />

              {/* כפתור קטן בתחתית המסגרת */}
              <circle cx="195" cy="145" r="3" fill="#361f52" />
            </g>

            {/* חץ מעבר עדין מהטלפון למחשב */}
            <path
              className="do-switch-arrow"
              d="M66 96 Q78 82 90 92"
              fill="none"
              stroke="#361f52"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray="4 4"
            />
            <path
              d="M85 87 L91 93 L83 96"
              fill="none"
              stroke="#361f52"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* אייקון טלפון קטן בצד */}
            <g className="do-phone-group">
              <rect
                x="24"
                y="98"
                width="42"
                height="74"
                rx="9"
                fill="#ffffff"
                stroke="#361f52"
                strokeWidth="3.5"
              />
              <rect
                x="30"
                y="108"
                width="30"
                height="50"
                rx="4"
                fill="#e8dcf9"
              />
              {/* סימון איקס קטן ועדין על הטלפון */}
              <path
                d="M40 128 L50 138 M50 128 L40 138"
                stroke="#ce0916"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle cx="45" cy="164" r="2.2" fill="#361f52" />
            </g>
          </svg>
        </div>

        {/* כרטיסיית ההודעה */}
        <div className="desktop-only-card">
          <h1 id="desktop-only-title" className="desktop-only-title">
            יש לפתוח את הלומדה במחשב
          </h1>

          <p id="desktop-only-desc" className="desktop-only-text">
            הלומדה מותאמת למסך מחשב לרוחב כדי שתוכלו לעבור על כל השלבים בצורה נוחה, ברורה ומלאה.
          </p>

          <div className="desktop-only-badge">
            פתחו את הקישור מהמחשב (במסך לרוחב) ונצא לדרך
          </div>
        </div>
      </div>
    </div>
  );
}