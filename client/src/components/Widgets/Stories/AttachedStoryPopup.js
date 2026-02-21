// React Imports
import React, { useState, useRef, useEffect } from "react";

// Shopify icons
import { XIcon, UploadIcon, DeleteIcon } from "@shopify/polaris-icons";

// Shopify Imports
import { Icon, Text, Button, ButtonGroup, TextField, Card, InlineError } from "@shopify/polaris";
import placeholderimage from "../../../assets/placeholderimage.png";
import AttachedReelPopup from "../PlayList/AttachedReelPopup";

// Third Party Imports
import { Swiper, SwiperSlide } from "swiper/react";
import { v4 as uuidv4 } from 'uuid';
import 'swiper/css';
import 'swiper/css/navigation';

// Custom Component
import ImageCroper from "./ImageCroper";

const AttachedStoryPopup = (props) => {

    // Props
    const { reels, setIsAttachedStoryPopupOpen, formData, setFormData, selectedReels, setSelectedReels, setAddStory, files, setFiles, fetchData, selectedItem, reelPagination, getReels } = props;

    // Hooks
    const fileInputRef = useRef(null);

    // State
    const [storyPicture, setStoryPicture] = useState(placeholderimage);
    const [isAttachedReelPopupOpen, setIsAttachedReelPopupOpen] = useState(false);
    const [openCropper, setOpenCropper] = useState(false);
    const [image, setImage] = useState(null);
    const [title, setTitle] = useState('');
    const [errors, setErrors] = useState({ title: false, image: false, reels: false });

    useEffect(() => {
        if (selectedItem.id) {
            setTitle(selectedItem.highlightTitle || '');
            setImage(selectedItem.coverImage || placeholderimage);
            setStoryPicture(selectedItem.coverImage || placeholderimage);

            const selectReels = selectedItem.selectedReels
                .map(id => reels.find(reel => reel._id === id))
                .filter(Boolean);
            setSelectedReels(selectedItem.selectedReels || []);
        }
    }, [selectedItem.id])

    const initialSelectedIds = selectedReels.map(reels => reels._id);

    const hideModal = () => {
        setIsAttachedStoryPopupOpen(false);
        setSelectedReels([]);
        setFormData((prev) => ({
            ...prev,
            coverImage: fetchData.coverImageurl,
        }));
    };

    const handleButtonClick = () => {
        fileInputRef.current.click();
    };

    const handleFileInputChange = (event) => {
        const uploadedFile = event.target.files[0];
        if (uploadedFile) {
            setFiles(uploadedFile);
            const imageUrl = URL.createObjectURL(uploadedFile);
            setStoryPicture(imageUrl);
            setImage(imageUrl);
        }

        if (event.target.files && event.target.files.length > 0) {
            setErrors((prev) => ({ ...prev, image: false }));
        }
    };

    const handleSelectedReels = (reels) => {
        setSelectedReels((prevReels) => {
            const updatedReels = reels.filter(
                (reel) => !prevReels.some((prevReel) => prevReel._id === reel._id)
            );

            const remainingReels = prevReels.filter(
                (prevReel) => reels.some((reel) => reel._id === prevReel._id)
            );

            return [...remainingReels, ...updatedReels];
        });
        if (reels.length > 0) {
            setErrors((prev) => ({ ...prev, reels: false }));
        } else {
            setErrors((prev) => ({ ...prev, reels: true }));
        }
    };

    const showAddReelPopup = () => {
        setIsAttachedReelPopupOpen(true)
    };

    const removeReel = (id) => {
        setSelectedReels((prev) => prev.filter((reel) => reel._id !== id));
    };

    const handleAddStory = () => {

        const newErrors = {
            title: title.trim() === '',
            image: !image,
            reels: selectedReels.length === 0
        };
        setErrors(newErrors);

        if (Object.values(newErrors).some((error) => error)) {
            return;
        }

        setSelectedReels(selectedReels)
        setIsAttachedStoryPopupOpen(false);
        setAddStory(true);

        const newStory = {
            id: uuidv4(),
            thumbnail: files,
            coverImage: storyPicture,
            highlightTitle: title,
            selectedReels: selectedReels,
        };

        const existingStoryIndex = formData.story.findIndex(
            story => story.id === selectedItem?.id
        );

        if (existingStoryIndex !== -1) {
            const updatedStories = [...formData.story];
            updatedStories[existingStoryIndex] = {
                ...updatedStories[existingStoryIndex],
                ...newStory,
                id: updatedStories[existingStoryIndex].id,
            };

            setFormData(prev => ({
                ...prev,
                story: updatedStories,
            }));
        } else {
            setFormData(prev => ({
                ...prev,
                story: [...prev.story, newStory],
            }));
        }

        setTitle('');
        setSelectedReels([])
    }

    const handleImageClick = () => {
        setOpenCropper(true);
    };

    const handleCropComplete = async (croppedBinary) => {
        const fileName = "cropped-profile.jpg";
        const croppedFile = new File([croppedBinary], fileName, {
            type: "image/jpeg",
            lastModified: Date.now(),
        });
        const croppedUrl = URL.createObjectURL(croppedFile);

        setImage(croppedUrl);
        setStoryPicture(croppedUrl);
        setFiles(croppedFile);
        setOpenCropper(false);
    };

    return (
        <div>
            <div className="modal-overlay">
                <div className="modal">
                    <div className="modal-content">
                        <div className="title-bar">
                            <Text variant="headingMd" as="h6">
                                {selectedItem.id ? "Edit New Story" : "Add New Story"}
                            </Text>
                            <div className="close-btn" onClick={hideModal}>
                                <Icon source={XIcon} tone="base" />
                            </div>
                        </div>
                        <div className="modal-body" style={{ display: "flex", flexDirection: "column", gap: "1rem", maxHeight: "550px", overflowY: "auto", scrollbarWidth: "none" }}>
                            <div>
                                <TextField
                                    label="Highlight Title"
                                    type="text"
                                    autoComplete="title"
                                    placeholder='Title here'
                                    value={title}
                                    onChange={(values) => {
                                        setTitle(values);
                                        if (values.trim() !== '') {
                                            setErrors((prev) => ({ ...prev, title: false }));
                                        }
                                    }}
                                    error={errors.title}
                                    id="title"
                                />
                                <div style={{ marginTop: "4px" }}>
                                    {errors.title && <InlineError message="Title is required" fieldID="title" />}
                                </div>
                            </div>

                            <div>
                                <Text as="p">Cover Image</Text>
                                <div style={{ display: "flex", alignItems: "center", gap: "2rem" }}>
                                    <div style={{
                                        width: "120px", height: "120px", marginTop: "10px", cursor: "pointer",
                                    }}>
                                        <img alt="" style={{ borderRadius: "50%", border: errors.image ? '1px solid red' : 'none', }} width="100%" height="100%" src={selectedItem.id ? image : storyPicture} />
                                    </div>
                                    <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                                        <div style={{ display: "none" }}>
                                            <input
                                                type="file"
                                                accept="image/*"
                                                style={{ display: "none" }}
                                                ref={fileInputRef}
                                                onChange={handleFileInputChange}
                                            />
                                        </div>
                                        <div style={{ width: "fit-content" }}>
                                            <Button icon={UploadIcon} onClick={handleButtonClick}>Upload Image</Button>
                                        </div>
                                        <Text as="p">
                                            Image's width & height should be equal <br />
                                            {image?.length > 0 &&
                                                <span style={{ color: 'blue', textDecoration: 'underline', cursor: "pointer", fontSize: "10px" }} onClick={handleImageClick}>Crop Image</span>
                                            }
                                        </Text>
                                    </div>
                                </div>
                                {errors.image && (
                                    <InlineError message="Cover image is required" fieldID="" />
                                )}
                            </div>
                            <div>
                                <Card padding={0}>
                                    <div style={{ padding: "20px" }}>
                                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
                                            <div>
                                                <h2 style={{ fontWeight: "600" }}>Selected Reels</h2>
                                                <span>Note: You can select more than one reel to show in a story.</span>
                                            </div>
                                            <div style={{ height: "fit-content" }}>
                                                <Button onClick={showAddReelPopup}>Select Reels</Button>
                                            </div>
                                        </div>
                                        <Swiper spaceBetween={12} slidesPerView={3}>
                                            {selectedReels.map((reel) => (
                                                <SwiperSlide key={reel._id}>
                                                    <div className="reel-wrapper">
                                                        <video style={{ width: "100%", height: "auto", borderRadius: "6px" }}>
                                                            {reel.reelUploadLink ? (
                                                                <source src={reel.reelUploadLink} alt={reel.reelTitle} type="video/mp4" />
                                                            ) : (
                                                                <source src={reel.trimmedVideoUploadLink} alt={reel.reelTitle} type="video/mp4" />
                                                            )}
                                                        </video>
                                                        <div className="reel-delete-btn" style={{ right: "0px" }} onClick={() => removeReel(reel._id)}>
                                                            <Icon source={DeleteIcon} tone="base" />
                                                        </div>
                                                    </div>
                                                </SwiperSlide>
                                            ))}
                                        </Swiper>
                                    </div>
                                </Card>

                                {errors.reels && (
                                    <div style={{ marginTop: "4px" }}>
                                        <InlineError message="Minimum One Reels Select" fieldID="" />
                                    </div>
                                )}
                            </div>
                        </div>
                        <div
                            style={{
                                display: "flex",
                                justifyContent: "end",
                                padding: "16px",
                                borderTop: "1px solid #e3e3e3",
                            }}
                        >
                            <ButtonGroup>
                                <Button onClick={hideModal}> Cancel</Button>
                                <Button variant="primary" onClick={handleAddStory}>{selectedItem.id ? "Update" : "Add"}</Button>
                            </ButtonGroup>
                        </div>

                        {openCropper && image && (
                            <ImageCroper image={image} setOpenCropper={setOpenCropper} onCropComplete={handleCropComplete} />
                        )}
                    </div>
                </div>
            </div>

            <AttachedReelPopup 
                reels={reels} 
                isAttachedReelPopupOpen={isAttachedReelPopupOpen} 
                setIsAttachedReelPopupOpen={setIsAttachedReelPopupOpen}
                onSelectionChange={handleSelectedReels} 
                initialSelectedIds={initialSelectedIds}
                initialSelectedReels={selectedReels}
				reelPagination={reelPagination}
				getReels={getReels}
            />
        </div>
    );
};

export default AttachedStoryPopup;