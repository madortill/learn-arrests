import React, { useRef, useEffect } from 'react';
import './DrivingBackground.css';

import roadBg from '../../assets/road_bg.png';
import drivingVideo from '../../assets/DrivingScreenVid.mp4';
import dashboardFrame from '../../assets/dashboard_frame.png';
import steeringWheel from '../../assets/steering_wheel.png';

export default function DrivingBackground({
  children,
  dashboardText = '',
  isBackground = false,
  interactiveWheel = false,
  wheelRotation = 0,
  isDragging = false,
  isDestinationReached = false,
  onWheelPointerDown,
  onWheelPointerMove,
  onWheelPointerUp,
}) {
  const videoRef = useRef(null);

  // האטת סרטון הכביש
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = 0.5;
    }
  }, []);

  const containerClasses = [
    'driving-container',
    isBackground ? 'driving-container--background' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const wheelWrapperClasses = [
    'steering-wheel-wrapper',
    !interactiveWheel ? 'is-static' : '',
    interactiveWheel && isDestinationReached ? 'destination-reached' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={containerClasses}
      aria-hidden={isBackground ? 'true' : undefined}
    >
      {/* סרטון הכביש */}
      <video
        ref={videoRef}
        className="driving-road-video"
        src={drivingVideo}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
      />

      {/* תמונת הרקע */}
      <img
        src={roadBg}
        alt=""
        className="road-background"
        draggable="false"
      />

      {/* אפקט זכוכית כהה */}
      <div className="road-glass-overlay" />

      {/* תוכן פנימי מעל הכביש ומתחת לדשבורד (למשל שלטים בשלב 22) */}
      {children}

      {/* מסגרת הדשבורד */}
      <img
        src={dashboardFrame}
        alt={isBackground ? '' : 'פנים הרכב'}
        className="dashboard-frame"
        draggable="false"
      />

      {/* צג הדשבורד */}
      <div className="dashboard-display">
        {dashboardText ? (
          <span className="display-text">{dashboardText}</span>
        ) : null}
      </div>

      {/* הגה */}
      <div className={wheelWrapperClasses}>
        <img
          src={steeringWheel}
          alt={isBackground ? '' : 'הגה'}
          className="steering-wheel"
          style={
            interactiveWheel
              ? {
                  transform: `rotate(${wheelRotation}deg)`,
                  cursor: isDragging ? 'grabbing' : 'grab',
                }
              : undefined
          }
          onPointerDown={interactiveWheel ? onWheelPointerDown : undefined}
          onPointerMove={interactiveWheel ? onWheelPointerMove : undefined}
          onPointerUp={interactiveWheel ? onWheelPointerUp : undefined}
          onPointerCancel={interactiveWheel ? onWheelPointerUp : undefined}
          draggable="false"
        />
      </div>
    </div>
  );
}