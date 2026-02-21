// React Imports
import React, { useEffect, useRef, useState } from 'react';

// Shopify polaris Imports
import { Button, ButtonGroup, Icon, RangeSlider, Text } from '@shopify/polaris';

// Shopify Icons
import { MinusIcon, PlusIcon, XIcon } from '@shopify/polaris-icons';

// Third Party Inports
import Cropper from "react-easy-crop";

function ImageCropper({ image, setOpenCropper, onCropComplete }) {

    // Hooks
    const cropperRef = useRef(null);

    // State
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);

    useEffect(() => {
        if (cropperRef.current) {
           
        }
    }, [zoom]);

    const handleCloseCropper = () => {
        setOpenCropper(false);
    };

    const getCroppedImg = async () => {
        const canvas = document.createElement("canvas");
        const imageElement = new Image();
        imageElement.crossOrigin = "anonymous";
        imageElement.src = image;

        await new Promise((resolve, reject) => {
            imageElement.onload = resolve;
            imageElement.onerror = reject;
        });

        const ctx = canvas.getContext("2d");

        canvas.width = croppedAreaPixels.width;
        canvas.height = croppedAreaPixels.height;
        ctx.drawImage(
            imageElement,
            croppedAreaPixels.x,
            croppedAreaPixels.y,
            croppedAreaPixels.width,
            croppedAreaPixels.height,
            0,
            0,
            croppedAreaPixels.width,
            croppedAreaPixels.height
        );

        return new Promise((resolve, reject) => {
            canvas.toBlob(
                (blob) => {
                    if (blob) resolve(blob);
                    else reject(new Error("Canvas toBlob failed"));
                },
                "image/jpeg"
            );
        });
    };

    const handleCrop = async () => {
        const croppedBinary = await getCroppedImg();
        onCropComplete(croppedBinary);
    };

    const handleZoomChange = (value) => {
        setZoom(value);
    };

    const handleZoomIn = () => setZoom((prev) => Math.min(prev + 0.1, 3));
    const handleZoomOut = () => setZoom((prev) => Math.max(prev - 0.1, 0.5));

    return (
        <div>
            <div className="modal-overlay">
                <div className="modal">
                    <div className="modal-content">
                        <div className="title-bar">
                            <Text variant="headingMd" as="h6">
                                Crop Image
                            </Text>
                            <div className="close-btn" onClick={handleCloseCropper}>
                                <Icon source={XIcon} tone="base" />
                            </div>
                        </div>
                        <div className="modal-body" style={{ height: '550px', width: '100%' }}>
                            <div style={{ flex: 1, overflow: 'hidden', display: 'flex', justifyContent: 'center', height: "500px" }}>
                                <div style={{ width: '100%', height: '100%', position: 'relative' }}>
                                    <Cropper
                                        image={image}
                                        crop={crop}
                                        zoom={zoom}
                                        aspect={1}
                                        cropShape="round"
                                        onCropChange={setCrop}
                                        onZoomChange={setZoom}
                                        onCropComplete={(_, croppedAreaPixels) => setCroppedAreaPixels(croppedAreaPixels)}
                                        style={{ width: '100%', height: '100%' }}
                                    />
                                </div>
                            </div>
                            <div style={{ marginTop: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Button onClick={handleZoomOut} icon={<Icon source={MinusIcon} />} />
                                <div style={{ margin: '0 16px', width: '100%' }}>
                                    <RangeSlider
                                        output
                                        min={0.5}
                                        max={3}
                                        step={0.1}
                                        value={zoom}
                                        onChange={(value) => handleZoomChange(parseFloat(value))}
                                    />
                                </div>
                                <Button onClick={handleZoomIn} icon={<Icon source={PlusIcon} />} />
                            </div>
                        </div>
                        <div
                            style={{
                                display: 'flex',
                                justifyContent: 'flex-end',
                                padding: '16px',
                                borderTop: '1px solid #e3e3e3',
                            }}
                        >
                            <ButtonGroup>
                                <Button onClick={handleCloseCropper}>Cancel</Button>
                                <Button primary onClick={handleCrop}>
                                    Crop
                                </Button>
                            </ButtonGroup>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default ImageCropper;