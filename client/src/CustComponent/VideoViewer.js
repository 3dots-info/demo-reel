import { Button, Icon, Text } from '@shopify/polaris';
import { XIcon } from '@shopify/polaris-icons';
import React from 'react';

export const VideoViewer = ({ openPreviewModal, setOpenPreviewModal }) => {

    return (
        openPreviewModal?.isOpen &&
        <div className="modal-overlay">
            <div className="modal">
                <div className="modal-content">
                    <div className="title-bar">
                        <Text variant="headingMd" as="h6">
                            How this widget looks
                        </Text>
                        <div className="close-btn" onClick={() => setOpenPreviewModal({ isOpen: false, data: null })}>
                            <Icon source={XIcon} tone="base" />
                        </div>
                    </div>
                    <div className="modal-body" style={{padding: "10px 0"}}>
                        <video
							src={openPreviewModal?.data}
                            autoPlay
                            loop
                            preload="none"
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
                    </div>
                    <div
                        style={{
                            display: "flex",
                            justifyContent: "end",
                            padding: "16px",
                            borderTop: "1px solid #e3e3e3",
                        }}
                    >
                        <Button onClick={() => setOpenPreviewModal({ isOpen: false, data: null })} >
                            Close
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    )
};

