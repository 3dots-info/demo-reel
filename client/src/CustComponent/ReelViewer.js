import { Button, Icon } from '@shopify/polaris';
import { XIcon } from '@shopify/polaris-icons';
import React, { useRef, useState } from 'react';

export const ReelViewer = ({ openPreviewModal, setOpenPreviewModal }) => {
    const [isMuted, setIsMuted] = useState(true);
    const videoRef = useRef(null);

    const handleToggleMute = () => {
        if (videoRef.current) {
            videoRef.current.muted = !isMuted;
            setIsMuted(!isMuted);
        }
    };

    return (
        openPreviewModal?.isOpen &&
        <div className="reels-library-modal">
            <div className="modal">
                <div style={{ position: "relative", width: "100%", height: "100%" }}>
                    <video
                        ref={videoRef}
                        src={openPreviewModal?.data}
                        autoPlay
                        loop
                        preload="none"
                        muted={isMuted}
                        style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                            borderRadius: "6px",
                        }}
                    >
                        <source
                            src={openPreviewModal?.data}
                            type="video/mp4"
                        />
                    </video>
                    <div
                        style={{
                            position: "absolute",
                            top: "5px",
                            right: "10px"
                        }}
                        onClick={() => setOpenPreviewModal({ isOpen: false, data: null })}
                    >
                        <Button size="">
                            <Icon source={XIcon} />
                        </Button>
                    </div>
                    <div
                        style={{
                            position: "absolute",
                            top: "35px",
                            right: "5px"
                        }}
                    >
                        <div class="muteButton" onClick={handleToggleMute}>
                            {isMuted ?
                                <svg width="301" height="301" viewBox="0 0 301 301" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <circle cx="150.605" cy="150.465" r="150" fill="black" fill-opacity="0.3" />
                                    <path d="M67.2725 171.299V137.965C67.2725 133.363 71.0035 129.632 75.6058 129.632H98.0826C99.7279 129.632 101.336 129.145 102.705 128.233L137.65 104.936C143.188 101.244 150.606 105.214 150.606 111.87V197.395C150.606 204.05 143.188 208.02 137.65 204.328L102.705 181.031C101.336 180.119 99.7279 179.632 98.0826 179.632H75.6058C71.0035 179.632 67.2725 175.901 67.2725 171.299Z" stroke="white" stroke-width="10" />
                                    <path d="M194.667 171.299L211.338 154.632M211.338 154.632L228 137.966M211.338 154.632L194.667 137.966M211.338 154.632L228 171.299" stroke="white" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" />
                                </svg>
                                :
                                <svg width="301" height="301" viewBox="0 0 301 301" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <circle cx="150.74" cy="150.465" r="150" fill="black" fill-opacity="0.3" />
                                    <path d="M67.4072 171.299V137.965C67.4072 133.363 71.1382 129.632 75.7406 129.632H98.2174C99.8626 129.632 101.471 129.145 102.84 128.233L137.785 104.936C143.323 101.244 150.741 105.214 150.741 111.87V197.395C150.741 204.05 143.323 208.02 137.785 204.328L102.84 181.031C101.471 180.119 99.8626 179.632 98.2174 179.632H75.7406C71.1382 179.632 67.4072 175.901 67.4072 171.299Z" stroke="white" stroke-width="10" />
                                    <path d="M188.24 117.132C188.24 117.132 200.74 129.632 200.74 150.465C200.74 171.299 188.24 183.799 188.24 183.799" stroke="white" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" /> <path d="M213.24 92.1318C213.24 92.1318 234.074 112.965 234.074 150.465C234.074 187.965 213.24 208.798 213.24 208.798" stroke="white" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" />
                                </svg>
                            }
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
};

