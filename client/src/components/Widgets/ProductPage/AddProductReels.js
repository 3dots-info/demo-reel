// React Imports
import React, { useEffect, useState, useRef } from "react"

// Shopify Imports
import { Button, Card, Divider, EmptyState, Icon, Text, InlineStack, Box, Page, BlockStack } from "@shopify/polaris"
import {
	ArrowLeftIcon,
	CartIcon,
	DeleteIcon,
	PlusIcon,
	DragHandleIcon,
	ViewIcon
} from "@shopify/polaris-icons"

// Third Party Imports
import { useNavigate, useParams } from "react-router-dom"
import { DndProvider, useDrag, useDrop } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';

// Custom Component
import { useShop } from '../../../services/ShopContext';
import useApi from '../../../CustComponent/Api';
import AttachedReelPopup from '../PlayList/AttachedReelPopup';
import { handleErrorResponse, useToastHandler } from '../../../services/ApiMesaageHandling';

// Images
import noStoryLogo from "../../../assets/accordionSvg/noStoryLogo.svg"
import placeholderimage from "../../../assets/placeholderimage.png"
import { ReelViewer } from "../../../CustComponent/ReelViewer";

const ItemType = 'REEL';

const AddProductReels = () => {

	useEffect(() => {
    // Initialize Tawk.to
    window.Tawk_API = window.Tawk_API || {};
    window.Tawk_LoadStart = new Date();

    const s1 = document.createElement("script");
    s1.async = true;
    s1.src = "https://embed.tawk.to/6830083f9804ee190879f2a0/1irtq0e69";
    s1.charset = "UTF-8";
    s1.setAttribute("crossorigin", "*");
    document.body.appendChild(s1);

    return () => {
      s1.remove();
    };
  }, []);
  
	// Hooks
	const navigate = useNavigate();
	const shopName = useShop();
	const showToast = useToastHandler();
	const { id } = useParams()
	const { Apicall } = useApi();

	// State
	const [loading, setLoading] = useState(false);
	const [isAttachedReelPopupOpen, setIsAttachedReelPopupOpen] = useState(false);
	const [reels, setReels] = useState([]);
	const [reelPagination, setReelPagination] = useState({})
	const [selectedReels, setSelectedReels] = useState([]);
	const [productHandle, setProductHandle] = useState("");
	const [fetchData, setFetchData] = useState([])

	const fetchStory = async (page = 1, search = "", interaction = "") => {
			if (!id) {
				return;
			}
			try {
				const { data, status, error } = await Apicall(`reels-library/attach-reels-list/?shop=${shopName}&page=${page}&search=${search}&sortBy=${interaction}`, "GET");
				if (status) {
					setReels(data?.data);
					setReelPagination(data?.pagination)
				} else {
					setReels([]);
					handleErrorResponse(error);
					return;
				}

				const { data: res, status: code, error: err } = await Apicall(`product-page-reels/get-reel-id/${id}?shop=${shopName}`, "GET");
				if (code) {
					setFetchData(res.data)
					setSelectedReels(res.data.selectedReels || []);
					setProductHandle(res.data.handle)
				} else {
					setFetchData([]);
					setSelectedReels([])
					handleErrorResponse(err);
					return;
				}

			} catch (error) {
				console.error("Error fetching story:", error.response?.data || error.message);
			}
	};

	const showAddReelPopup = () => {
		setIsAttachedReelPopupOpen(true)
	}

	const handleSelectedReels = reels => {
		setSelectedReels(prevReels => {
			const updatedReels = reels.filter(
				reel => !prevReels.some(prevReel => prevReel._id === reel._id)
			)

			const remainingReels = prevReels.filter(prevReel =>
				reels.some(reel => reel._id === prevReel._id)
			)

			return [...remainingReels, ...updatedReels]
		})
	}

	const removeReel = id => {
		setSelectedReels(prev => prev.filter(reel => reel._id !== id))
	}

	const initialSelectedIds = selectedReels.map(reels => reels._id)

	const handleSubmit = async () => {
		const passData = {
			selectedReels: initialSelectedIds,
		}
		setLoading(true)
		try {
			const { data, status, error } = await Apicall(`product-page-reels/update-reels/${id}?shop=${shopName}`, "PATCH", passData);

			if (status) {
				showToast(data.message)
				setSelectedReels([])
				setLoading(false)
				navigate("/widgets/productpage")
			} else {
				// handleErrorResponse(error)
				showToast(error, true)
				setLoading(false)
			}
		} catch (error) {
			handleErrorResponse(error)
			setLoading(false)
		}
	}

	const moveReel = (fromIndex, toIndex) => {
		const updated = [...selectedReels];
		const [moved] = updated.splice(fromIndex, 1);
		updated.splice(toIndex, 0, moved);
		setSelectedReels(updated);
	};

	return (
		<Page backAction={{onAction : () => navigate("/widgets/productpage")}}>
			<BlockStack gap={200}>
				<Card>
					<InlineStack align="space-between" blockAlign="center">
						<div
							style={{
								display: "flex",
								alignItems: "center",
								gap: "1rem",
							}}
						>
							<img
								src={
									fetchData.imageUrl == null
										? placeholderimage
										: fetchData.imageUrl
								}
								width="80px"
								height="80px"
							/>
							<div>
								<h2
									style={{
										fontSize: "13px",
										fontWeight: "bold",
										marginTop: "8px",
									}}
								>
									{fetchData.title}
								</h2>
							</div>
						</div>
						<div>
							<Button onClick={() => window.open(`https://${(shopName)}/products/${productHandle}`)}>
								<div
									style={{
										display: "flex",
										alignItems: "center",
										columnGap: "2px",
									}}
								>
									<Icon source={CartIcon} tone="base" /> View Products
								</div>
							</Button>
						</div>
					</InlineStack>
				</Card>

				<Card padding={0}>
					<div
						style={{
							padding: "10px",
							display: "flex",
							justifyContent: "space-between",
							alignItems: "center"
						}}
					>
						<div>
							<h2 style={{ fontSize: "13px", fontWeight: "bold" }}>
								Reels
							</h2>
							<span style={{ color: "#6b6b6b" }}>
								Showcase your products with engaging video content to drive customer engagement.
							</span>
						</div>

						<div>
							<Button onClick={showAddReelPopup}>
								<div
									style={{
										display: "flex",
										alignItems: "center",
										columnGap: "2px",
									}}
								>
									<Icon source={PlusIcon} tone="base" /> Attached
									Reels
								</div>
							</Button>
						</div>
					</div>

					<Divider />

					<Box padding={400}>
						<DndProvider backend={HTML5Backend}>
							<Box borderColor="border" borderWidth="025" borderRadius="200">
								{selectedReels?.length > 0 ? (
									<div>
										{selectedReels?.map((reel, index) => (
											<DraggableReel
												key={reel._id}
												reel={reel}
												index={index}
												moveReel={moveReel}
												removeReel={removeReel}
											/>
										))}
									</div>
								) : (
									<div
										style={{
											display: "flex",
											alignItems: "center",
											justifyContent: "center",
											height: "100%",
										}}
									>
										<EmptyState
											heading="No Reel Attached with product"
											image={noStoryLogo}
										>
											<Button
												variant="primary"
												onClick={showAddReelPopup}
											>
												<div
													style={{
														display: "flex",
														alignItems: "center",
														columnGap: "2px",
													}}
												>
													<Icon source={PlusIcon} tone="base" />{" "}
													Attach Reels
												</div>
											</Button>
										</EmptyState>
									</div>
								)}
							</Box>
						</DndProvider>
					</Box>

					<div
						style={{
							display: "flex",
							justifyContent: "end",
							padding: "16px",
							borderTop: "1px solid #e3e3e3",
						}}
					>
						<Button
							variant="primary"
							onClick={handleSubmit}
							loading={loading}
						>
							Update
						</Button>
					</div>
				</Card>

				<AttachedReelPopup
					reels={reels}
					isAttachedReelPopupOpen={isAttachedReelPopupOpen}
					setIsAttachedReelPopupOpen={setIsAttachedReelPopupOpen}
					onSelectionChange={handleSelectedReels}
					initialSelectedIds={initialSelectedIds}
					initialSelectedReels={selectedReels}
					reelPagination={reelPagination}
					getReels={fetchStory}
				/>
			</BlockStack>
		</Page>
	)
}

export default AddProductReels


function DraggableReel({ reel, index, moveReel, removeReel }) {
	const boxRef = useRef(null)
	const [openPreviewButton, setOpenPreviewButton] = useState({open: false, index: null});
	const [openPreviewModal, setOpenPreviewModal] = useState({isOpen: false, data: null});

	const [{ isDragging }, drag, preview] = useDrag({
		type: ItemType,
		item: { index },
		collect: (monitor) => ({
			isDragging: monitor.isDragging(),
		}),
	})

	const [, drop] = useDrop({
		accept: ItemType,
		hover: (draggedItem) => {
			if (draggedItem.index !== index) {
				moveReel(draggedItem.index, index)
				draggedItem.index = index
			}
		},
	})

	useEffect(() => {
		if (boxRef.current) {
		  preview(boxRef.current)
		}
	}, [preview])

	const dragStyles = {
		border: isDragging ? '1px solid #007aff' : 'none',
		boxShadow: isDragging ? '0 4px 10px rgba(0, 0, 0, 0.2)' : 'none',
		backgroundColor: isDragging ? '#f0f0f0' : 'transparent',
		borderRadius: '8px',
		transition: 'all 150ms ease',
	}
	
	return (
		<div ref={drop}>
			<div ref={boxRef} style={dragStyles}>
				<Box padding={200} borderColor="border" borderBlockEndWidth="025" background="bg-subdued">
					<div style={{display: "flex", justifyContent: "space-between", alignItems: "center"}}>
						<div ref={drag} style={{ cursor: "grab" }}>
							<Icon source={DragHandleIcon} tone="base" />
						</div>
						
						<div 
							className="playlist-video-wrapper"
							style={{position: "relative"}}
							onMouseEnter={() => {
								setOpenPreviewButton({open: true, index: index});
							}}
							onMouseLeave={() => {
								setOpenPreviewButton({open: false, index: null});
							}}
						>
							{(openPreviewButton?.open && (openPreviewButton?.index == index)) &&
								<div
									style={{
										position: 'absolute',
										zIndex: 5,
										top: 0,
										left: 0,
										right: 0,
										bottom: 0,
										margin: "auto",
										width: "15px",
										height: "15px",
									}}
								>
									<Button size=""
										onClick={(e) => {
											e.stopPropagation();
											setOpenPreviewModal({ isOpen: true, data: reel?.reelUploadLink })}
										}
									>
										<InlineStack gap={100} blockAlign="center">
											<Icon source={ViewIcon} />
										</InlineStack>
									</Button>
								</div>
							}
							<video
								src={reel?.trimmedVideoUploadLink}
								style={{
									width: "100%",
									height: "100%",
									objectFit: "cover",
									borderRadius: "6px",
                                	opacity: openPreviewButton?.index == index ? "0.3" : "1"
								}}
							/>
						</div>
						
						<p
							style={{ 
								width: "calc(100% - 150px)",
								overflow: "hidden",
								textOverflow: "ellipsis",
								whiteSpace: "nowrap"
							}}
						>
							{reel.reelTitle}
						</p>
						<div onClick={() => removeReel(reel._id)} style={{ cursor: "pointer", width: "30px" }}>
							<Icon source={DeleteIcon} tone="critical" />
						</div>
					</div>
				</Box>
			</div>
			<ReelViewer
				openPreviewModal={openPreviewModal}
				setOpenPreviewModal={setOpenPreviewModal}
			/>
		</div>
	)
}




			{/* <div
					style={{
						padding: "20px",
						height: "calc(100vh - 341px)",
						overflow: "auto",
						scrollbarWidth: "thin",
					}}
				>
					{selectedReels.length > 0 ? (
						<>
							<div
								className="grid-view"
								style={{
									display: "flex",
									gap: "1rem",
									flexWrap: "wrap",
								}}
							>
								{selectedReels.map(reel => (
									<div
										key={reel._id}
										style={{
											textAlign: "center",
											position: "relative",
											width: "fit-content",
										}}
									>
										<video
											style={{
												width: "176.5px",
												height: "100%",
												borderRadius: "6px",
											}}
										>
											{reel.reelUploadLink ? (
												<source
													src={reel.reelUploadLink}
													alt={reel.reelTitle}
													type="video/mp4"
												/>
											) : (
												<source
													src={
														reel.trimmedVideoUploadLink
													}
													alt={reel.reelTitle}
													type="video/mp4"
												/>
											)}
										</video>
										<div
											className="reel-delete-btn"
											style={{
												position: "absolute",
												right: "0px",
											}}
											onClick={() => removeReel(reel._id)}
										>
											<Icon
												source={DeleteIcon}
												tone="base"
											/>
										</div>
									</div>
								))}
							</div>
						</>
					) : (
						<div
							style={{
								display: "flex",
								alignItems: "center",
								justifyContent: "center",
								height: "100%",
							}}
						>
							<EmptyState
								heading="No Reel Attached with product"
								image={noStoryLogo}
							>
								<Button
									variant="primary"
									onClick={showAddReelPopup}
								>
									<div
										style={{
											display: "flex",
											alignItems: "center",
											columnGap: "2px",
										}}
									>
										<Icon source={PlusIcon} tone="base" />{" "}
										Attach Reels
									</div>
								</Button>
							</EmptyState>
						</div>
					)}
				</div> */}
