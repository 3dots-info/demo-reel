import { useState, useRef } from "react";
import "./demo.css"

export default function VideoPlayer() {
    const [playSecond, setPlaySecond] = useState(false);
    const firstVideoRef = useRef(null);
    const secondVideoRef = useRef(null);

    // Handle first video end
    const handleFirstVideoEnd = () => {
        setPlaySecond(true);
        setTimeout(() => {
            secondVideoRef.current?.play();
        }, 500);
    };

    return (
        <div className="video-container">
            {/* First Video */}
            <div className="video-box slide-in">
                <video
                    ref={firstVideoRef}
                    src="https://customize-video.s3.ap-south-1.amazonaws.com/video1.mp4"
                    width="200px"
                    height="500px"
                    autoPlay
                    onEnded={handleFirstVideoEnd}
                />
            </div>

            {/* Second Video (Hidden initially) */}
            {playSecond && (
                <div className="video-box slide-in">
                    <video
                        ref={secondVideoRef}
                        src="https://customize-video.s3.ap-south-1.amazonaws.com/video2.mp4"
                        width="100%"
                        height="500px"
                    />
                </div>
            )}
        </div>
    );
}
