// React Imports
import React, { useState, useEffect, useRef } from "react"

// Shopify Imports
import { XIcon, SearchIcon, ViewIcon } from "@shopify/polaris-icons"
import {
	Icon,
	Text,
	Card,
	IndexTable,
	Checkbox,
	useIndexResourceState,
	Button,
	Scrollable,
	TextField,
	Badge,
	Tooltip,
	InlineGrid,
	Box,
	Select,
	InlineStack
} from "@shopify/polaris"
import { ReelViewer } from "../../../CustComponent/ReelViewer"

const AttachedReelPopup = ({
	reels,
	isAttachedReelPopupOpen,
	setIsAttachedReelPopupOpen,
	onSelectionChange,
	initialSelectedIds,
	initialSelectedReels,
	reelPagination,
	getReels,
	setPassData = () => {},
	singleSelect = false
}) => {
	// State
	const [selectedReels, setSelectedReels] = useState([])
	const [selectedIds, setSelectedIds] = useState([])
	const [searchQuery, setSearchQuery] = useState("")
	const timeoutRef = useRef(null);
	const [currentInteraction, setCurrentInteraction] = useState("")
	const [openPreviewButton, setOpenPreviewButton] = useState({open: false, index: null});
	const [openPreviewModal, setOpenPreviewModal] = useState({isOpen: false, data: null});
	
	const filterOptions = [
		{label: 'All', value: ''},
		{label: 'Button/Link', value: 'buttonLink'},
		{label: 'Shoppable', value: 'tagProduct'},
		{label: 'Quiz', value: 'quiz'},
		{label: 'None', value: 'noAction'}
	];

	const hideModal = () => {
		setIsAttachedReelPopupOpen(false)
		setSelectedReels([])
		setSelectedIds([])
		setCurrentInteraction("")
		setSearchQuery("")
	}

	const handleInteraction = (value) => {
		setCurrentInteraction(value)
        getReels(1, searchQuery, value);
	}

	useEffect(() => {
		if (isAttachedReelPopupOpen) {			
			setSelectedIds(initialSelectedIds || [])
			// const updatedSelectedReels = reels?.filter(reel =>
			// 	(initialSelectedIds || []).includes(reel._id)
			// )
			setSelectedReels(initialSelectedReels)
		}
	}, [isAttachedReelPopupOpen])

	const resourceName = { singular: "reel", plural: "reels" }

	const { selectedResources, allResourcesSelected, handleSelectionChange } =
		useIndexResourceState(reels)

	const handleCheckboxChange = id => {
		if(singleSelect) {
			setSelectedIds([id])
			setSelectedReels(reels?.filter(reel => reel._id == id))
		} else {
			setSelectedIds(prevSelectedIds => {
				const updatedSelectedIds = prevSelectedIds.includes(id)
					? prevSelectedIds.filter(reelId => reelId !== id)
					: [...prevSelectedIds, id]
				return updatedSelectedIds
			})
	
			// Update selectedReels based on updatedSelectedIds
			setSelectedReels(prevSelectedReels => {
				const updatedSelectedReels = prevSelectedReels?.some(reel => reel._id == id)
					? prevSelectedReels.filter(reel => reel._id !== id)
					: [...prevSelectedReels, ...reels?.filter(reel => reel._id == id)]
				return updatedSelectedReels
			})
		}

	}

	const handleSelect = async () => {
		if (onSelectionChange) {
			await onSelectionChange(selectedReels)

			setPassData(true)
		}
		// setSelectedReels([]);
		// setSelectedIds([]);
		hideModal()
	}

	const handleFormChange = value => {
		setSearchQuery(value)
	}

	useEffect(() => {
		if(searchQuery) {
			if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }

            timeoutRef.current = setTimeout(() => {
                getReels(1, searchQuery, currentInteraction);
            }, 1000);
		} else {
			getReels(1, "", currentInteraction)
		}
	}, [searchQuery])

	// const filteredReels = reels.filter(reel =>
	// 	reel.reelTitle.toLowerCase().includes(searchQuery.toLowerCase())
	// )

	const EmptyState = () => (
		<div
			style={{
				display: "flex",
				justifyContent: "center",
				alignItems: "center",
				height: "280px",
			}}
		>
			<div style={{ width: "306px", textAlign: "center" }}>
				{/* <div style={{ width: "200px", height: "200px", margin: "0 auto" }}>
                    <img alt="" width="100%" height="100%" style={{ objectFit: "cover" }} />
                </div> */}
				<Text variant="headingLg" as="h6">
					No Reels Found
				</Text>
			</div>
		</div>
	)

	const rowMarkup =
		Array.isArray(reels) && reels?.length > 0
			? reels?.map(
					(
						{ _id, trimmedVideoUploadLink, reelUploadLink, reelTitle, isShoppable },
						index
					) => (
						<IndexTable.Row
							id={_id}
							key={_id}
							selected={selectedResources.includes(_id)}
							position={index}
							onClick={() => handleCheckboxChange(_id)}
						>
							<IndexTable.Cell className="table-checkbox-cell">
								<div onClick={event => event.stopPropagation()}>
									<Checkbox
										checked={selectedIds.includes(_id)}
										onChange={() =>
											handleCheckboxChange(_id)
										}
									/>
								</div>
							</IndexTable.Cell>
							<IndexTable.Cell>
								<div
									style={{
										display: "flex",
										alignItems: "center",
										gap: "7px",
									}}
								>
									<div
										style={{
											width: "50px",
											height: "50px",
											position: "relative"
										}}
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
														setOpenPreviewModal({ isOpen: true, data: reelUploadLink })}
													}
												>
													<InlineStack gap={100} blockAlign="center">
														<Icon source={ViewIcon} />
													</InlineStack>
												</Button>
											</div>
										}
										<video
											style={{
												width: "100%",
												height: "100%",
												objectFit: "cover",
												borderRadius: "6px",
                                    			opacity: openPreviewButton?.index == index ? "0.3" : "1"
											}}
										>
											<source
												src={trimmedVideoUploadLink}
												type="video/mp4"
											/>
										</video>
									</div>
									<Tooltip
										content={reelTitle}
										dismissOnMouseOut
										preferredPosition="above"
									>
										<div
											style={{
												whiteSpace: "nowrap",
												overflow: "hidden",
												textOverflow: "ellipsis",
												maxWidth: "200px",
											}}
										>
											{reelTitle}
										</div>
									</Tooltip>
								</div>
							</IndexTable.Cell>
							<IndexTable.Cell>
								{isShoppable === "Shoppable" ? (
									<Badge tone="success">Shoppable</Badge>
								) : isShoppable === "Quiz" ? (
									<Badge tone="attention">Quiz</Badge>
								) : isShoppable === "Button/Link" ? (
									<Badge tone="info">Button/Link</Badge>
								) : (
									<Badge>None</Badge>
								)}
							</IndexTable.Cell>
						</IndexTable.Row>
					)
				)
			: null

	return (
		<div>
			{isAttachedReelPopupOpen && (
				<div className="modal-overlay">
					<div className="modal">
						<div className="modal-content">
							<div className="title-bar">
								<Text variant="headingMd" as="h6">
									Attach Reels
								</Text>
								<div className="close-btn" onClick={hideModal}>
									<Icon source={XIcon} tone="base" />
								</div>
							</div>
							<div className="modal-body">
								<Card padding={0}>
									{/* <div style={{ padding: "16px" }}>
										<TextField
											value={searchQuery}
											placeholder="Search reels..."
											onChange={handleFormChange}
											prefix={
												<Icon
													source={SearchIcon}
													tone="base"
												/>
											}
											autoComplete="off"
										/>
									</div> */}

									<Box padding={300}>
										<InlineGrid gap={200} columns={['twoThirds', 'oneThird']}>
											<TextField
												value={searchQuery}
												placeholder="Filter by reel title"
												onChange={handleFormChange}
												prefix={
													<Icon
														source={SearchIcon}
														tone="base"
													/>
												}
												autoComplete="off"
											/>
											<Select
												options={filterOptions}
												onChange={handleInteraction}
												value={currentInteraction}
											/>
										</InlineGrid>
									</Box>

									<Scrollable
										shadow
										style={{ height: "400px" }}
										focusable
									>
										<IndexTable
											resourceName={resourceName}
											itemCount={reels.length}
											selectedItemsCount={
												allResourcesSelected
													? "All"
													: selectedResources.length
											}
											onSelectionChange={
												handleSelectionChange
											}
											headings={[
												{ title: "" },
												{ title: "Reels" },
												{ title: "" }
											]}
											emptyState={<EmptyState />}
											selectable={false}
											pagination={
												reelPagination?.total > 10 ? {
													hasNext: reelPagination?.page < Math.ceil(reelPagination?.total/reelPagination?.limit),
													hasPrevious: reelPagination?.page > 1,
													onNext: () => {
														getReels(reelPagination?.page + 1, searchQuery, currentInteraction)
													},
													onPrevious: () => {
														getReels(reelPagination?.page - 1, searchQuery, currentInteraction)
													},
												}
												: null
											}
										>
											{rowMarkup}
										</IndexTable>
									</Scrollable>
								</Card>
							</div>
							<div
								style={{
									display: "flex",
									justifyContent: "end",
									padding: "16px",
									borderTop: "1px solid #e3e3e3",
								}}
							>
								<Button
									onClick={handleSelect}
									disabled={selectedReels.length === 0}
								>
									Select
								</Button>
							</div>
						</div>
					</div>
				</div>
			)}
			<ReelViewer
				openPreviewModal={openPreviewModal}
				setOpenPreviewModal={setOpenPreviewModal}
			/>
		</div>
	)
}

export default AttachedReelPopup
