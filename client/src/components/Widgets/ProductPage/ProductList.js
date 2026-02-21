// React Imports
import React, { useCallback, useEffect, useState } from "react"

// Shopify Imports
import {
	ActionList,
	Button,
	ButtonGroup,
	Card,
	Combobox,
	Divider,
	EmptyState,
	Icon,
	IndexTable,
	Popover,
	Text,
	useBreakpoints,
	useIndexResourceState,
	Banner,
	Box,
	InlineStack,
	Page,
	BlockStack
} from "@shopify/polaris"
import {
	ArrowLeftIcon,
	DeleteIcon,
	EditIcon,
	MenuVerticalIcon,
	SearchIcon,
	UploadIcon,
	XIcon,
} from "@shopify/polaris-icons"

// Third Party Imports
import { useNavigate } from "react-router-dom"

// Custom Component
import { useShop } from "../../../services/ShopContext"
import AttachedReelPopup from "../PlayList/AttachedReelPopup"
import useApi from "../../../CustComponent/Api"

// Images
import placeholderimage from "../../../assets/placeholderimage.png"
import TechLifeMedia from "../../../assets/TechLifeMedia.png"
import {
	handleErrorResponse, useToastHandler
} from "../../../services/ApiMesaageHandling"
import { usePlan } from "../../../services/PlanContext"

const ProductList = () => {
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
	const navigate = useNavigate()
	const shopName = useShop()
	const { selectedPlans, getSelectedPlan } = usePlan()
	const showToast = useToastHandler();
	const { Apicall } = useApi()

	// State
	const [loading, setLoading] = useState(false)
	const [searchValue, setSearchValue] = useState("")
	const [activePopoverId, setActivePopoverId] = useState(null)
	const [selectedIds, setSelectedIds] = useState([])
	const [reels, setReels] = useState([])
	const [reelPagination, setReelPagination] = useState({})
	const [isAttachedReelPopupOpen, setIsAttachedReelPopupOpen] =
		useState(false)
	const [selectedReels, setSelectedReels] = useState([])
	const [productData, setProductData] = useState([])
	const [id, setID] = useState("")
	const [passData, setPassData] = useState(false)
	const [page, setPage] = useState(1)
	const [paginations, setPaginations] = useState({})
	const [storydToDelete, setStorydToDelete] = useState(null)
	const [isDeletePopupOpen, setIsDeletePopupOpen] = useState(false)
	const [debouncedSearchValue, setDebouncedSearchValue] = useState("")
	const [status, setStatus] = useState({ reelStatus: "" })
	const [statusFilterDisplay, setStatusFilterDisplay] = useState("All")
	const [filterValue, setFilterValue] = useState("")
	const [isFilterOpen, setDisOnFilter] = useState(false)

	const fetchProductData = async () => {
		try {
			const { data, status, error } = await Apicall(
				`product-page-reels/get-reels?shop=${shopName}&page=${page}&limit=10&search=${searchValue}&sort=${filterValue}`,
				"GET"
			)
			if (status) {
				setStatus({ reelStatus: data?.productPageStatus?.reelStatus })
				setProductData(data?.data)
				setPaginations(data?.pagination)
				if (data.data.length === 0 && page > 1) {
					setPage(page - 1)
				}
			} else {
				handleErrorResponse(error)
			}
		} catch (error) {
			console.log(error)
		}
	}

	useEffect(() => {
		fetchProductData()
	}, [page, debouncedSearchValue, filterValue])

	useEffect(() => {
		getSelectedPlan()
	}, [])

	const disOnPopoverActive = () => setDisOnFilter(isFilterOpen => !isFilterOpen)

	const handleFilterChange = (value, content) => {
		setFilterValue(value)
		setStatusFilterDisplay(content)
		setPage(1)
		disOnPopoverActive()
	}

	const handleSearchChange = value => {
		setSearchValue(value)
	}

	useEffect(() => {
		const debounceTimeout = setTimeout(() => {
			setDebouncedSearchValue(searchValue)
		}, 300)

		return () => clearTimeout(debounceTimeout)
	}, [searchValue])

	const getReels = async (page = 1, search = "", interaction = "") => {
		try {
			const { data, status, error } = await Apicall(
				`reels-library/attach-reels-list/?shop=${shopName}&page=${page}&search=${search}&sortBy=${interaction}`,
				"GET"
			)
			if (status) {
				setReels(data?.data || [])
				setReelPagination(data?.pagination)
			} else {
				handleErrorResponse(error)
				setReels([])
			}
		} catch (error) {
			setReels([])
		}
	}

	useEffect(() => {
		const updateReels = async () => {
			const passData = {
				selectedReels: initialSelectedIds,
			}
			try {
				const { data, status, error } = await Apicall(
					`product-page-reels/update-reels/${id}?shop=${shopName}`,
					"PATCH",
					passData
				)

				if (status) {
					showToast(data.message)
					setSelectedReels([])
					setPassData(false)
					fetchProductData()
				} else {
					showToast(error, true)
				}
			} catch (error) {
				console.error(error.message);
			}
		}
		if (passData) {
			updateReels()
		}
	}, [passData])

	const hideModal = () => {
		setIsDeletePopupOpen(false)
		setStorydToDelete(null)
	}

	const resourceIDResolver = product => {
		return product.id
	}

	const {
		selectedResources,
		allResourcesSelected,
		handleSelectionChange: originalHandleSelectionChange,
	} = useIndexResourceState(productData, {
		resourceIDResolver,
	})

	const handleSelectionChange = (
		selectionType,
		isSelecting,
		selection,
		_position
	) => {
		setActivePopoverId(null)
		originalHandleSelectionChange(
			selectionType,
			isSelecting,
			selection,
			_position
		)
	}

	useEffect(() => {
		if (selectedResources.length > 0) {
			setSelectedIds(selectedResources)
		} else {
			setSelectedIds([])
		}
	}, [selectedResources])

	const toggleActive = useCallback(id => {
		setActivePopoverId(prevId => (prevId === id ? null : id))
	}, [])

	const handleDeletePopup = id => {
		setStorydToDelete(id)
		setIsDeletePopupOpen(true)
		toggleActive(id)
	}

	const handleDeleteSingleStory = async ids => {
		setLoading(true)
		try {
			const { data, status, error } = await Apicall(
				`product-page-reels/delete-reels/${ids}`,
				"DELETE"
			)

			if (status) {
				showToast(data.message)
				setLoading(false)
				hideModal()
				toggleActive()
				fetchProductData()
				setSelectedIds([])
			} else {
				handleErrorResponse(error)
			}
		} catch (error) {
			handleErrorResponse(error)
		} finally {
			setLoading(false)
		}
	}

	const DeletePopup = () => {
		if (!storydToDelete) return null
		return (
			<div className="modal-overlay">
				<div className="modal">
					<div
						className="title-bar"
						style={{ color: "#fff", backgroundColor: "#E51C00" }}
					>
						<Text variant="headingMd" as="h6">
							Remove Reels
						</Text>
						<div className="close-btn" onClick={hideModal}>
							<Icon source={XIcon} />
						</div>
					</div>
					<div
						className="modal-body d-flex flex-direction"
						style={{ rowGap: "16px" }}
					>
						<Text variant="headingMd" as="h6">
							Are you sure you want to Remove Reels ?
						</Text>
						<ButtonGroup>
							<Button
								onClick={() =>
									handleDeleteSingleStory(storydToDelete)
								}
								loading={loading}
							>
								Yes
							</Button>
							<Button variant="primary" onClick={hideModal}>
								No
							</Button>
						</ButtonGroup>
					</div>
				</div>
			</div>
		)
	}

	const initialSelectedIds = selectedReels.map(reels => reels._id)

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

	const handleStatusPopup = async item => {
		try {
			const { data, status, error } = await Apicall(
				`change-product-staus/status?shopName=${shopName}`,
				"PATCH",
				{ reelStatus: item }
			)
			if (status) {
				showToast(data.message)
				fetchProductData()
			} else {
				handleErrorResponse(error)
			}
		} catch (error) {
			handleErrorResponse(error)
		}
	}

	return (
		<Page title="Product Page Reels"
			backAction={{ onAction: () => navigate("/widgets") }}
			primaryAction={
				<ButtonGroup fullWidth variant="segmented">
					<Button
                        variant={status.reelStatus ? "primary" : "secondary"}
						onClick={() => {
							status.reelStatus === false &&
								handleStatusPopup(true)
						}}
					>
						<div
							style={{
								display: "flex",
								columnGap: "6px",
								alignItems: "center"
							}}
						>
							Publish
						</div>
					</Button>
					<Button
                        variant={status.reelStatus ? "secondary" : "primary"}
						onClick={() => {
							status.reelStatus === true &&
								handleStatusPopup(false)
						}}
					>
						<div
							style={{
								display: "flex",
								columnGap: "6px",
								alignItems: "center",
							}}
						>
							Draft
						</div>
					</Button>
				</ButtonGroup>
			}
		>
			<BlockStack gap={200}>
				{selectedPlans.pp_r_reached && (
					<Banner
						title="Limit Reached"
						tone="warning"
						action={{ content: 'Upgrade plan', onAction: () => navigate("/pricing"), variant: 'primary' }}
					>
						<p>Your current plan allows you to attach reels with only 1 Product. Please Upgrade your plan</p>
					</Banner>
				)}
				<div style={{ position: "relative" }}>
					<Card padding={0}>
						<div style={{ padding: "8px" }}>
							<InlineStack blockAlign="center" wrap={false}>
								<Box width="100%">
									<Combobox
										activator={
											<Combobox.TextField
												prefix={<Icon source={SearchIcon} />}
												label="Search tags"
												labelHidden
												value={searchValue}
												placeholder="Search products"
												autoComplete="off"
												onChange={handleSearchChange}
											/>
										}
									></Combobox>
								</Box>
								<Box padding={400}>
									<InlineStack gap={200} blockAlign='center' wrap={false}>
										<Text as="p"> Filter: </Text>
										<div style={{ width: "150px" }}>
											<Popover
												fullWidth
												active={isFilterOpen}
												activator={<Button
													onClick={disOnPopoverActive}
													textAlign="start"
													fullWidth
													disclosure
												>
													{" "}
													{statusFilterDisplay}{" "}
												</Button>}
												autofocusTarget="first-node"
												onClose={disOnPopoverActive}
											>
												<ActionList
													actionRole="menuitem"
													items={[
														{
															content: "All",
															onAction: () =>
																handleFilterChange(
																	"", "All"
																),
														},
														{
															content: "Tagged with Reels",
															onAction: () =>
																handleFilterChange(
																	"reels", "Tagged with Reels"
																),
														},
													]}
												/>
											</Popover>
										</div>
									</InlineStack>
								</Box>
							</InlineStack>
						</div>
						<Divider />
						<IndexTable
							// condensed={useBreakpoints().smDown}
							itemCount={productData.length}
							selectedItemsCount={
								allResourcesSelected
									? "All"
									: selectedResources.length
							}
							headings={[
								{ title: "Product" },
								{ title: "Attched reels" },
								{ title: "" },
							]}
							selectable={false}
							onSelectionChange={handleSelectionChange}
							pagination={paginations.hasNextPage || paginations.hasPreviousPage ? {
								hasNext: paginations.hasNextPage,
								hasPrevious: paginations.hasPreviousPage,
								onNext: () => { if (paginations.hasNextPage) { setPage(paginations.currentPage + 1); } },
								onPrevious: () => { if (paginations.hasPreviousPage) { setPage(paginations.currentPage - 1); } }
							} : null}
							emptyState={
								<div
									style={{
										display: "flex",
										alignItems: "center",
										justifyContent: "center",
										height: "100%",
									}}
								>
									<EmptyState
										heading="Attach reels to this Reel Pop"
										image={TechLifeMedia}
									></EmptyState>
								</div>
							}
						>
							{productData.length > 0
								? productData.map((item, index) => (
									<IndexTable.Row
										id={item.id}
										key={item.id}
										selected={selectedResources.includes(
											item.id
										)}
										position={index}
										onClick={() => navigate(`/widgets/productpage/edit_product/${item.id}`)}
									>
										<IndexTable.Cell>
											<div
												style={{
													display: "flex",
													alignItems: "center",
												}}
											>
												<div
													style={{
														width: "50px",
														height: "50px",
														marginRight: "10px",
													}}
												>
													<img
														style={{
															width: "100%",
															height: "100%",
															objectFit: "cover",
															borderRadius: "6px",
														}}
														src={
															item.imageUrl ==
																null
																? placeholderimage
																: item.imageUrl
														}
														alt="Thumbnail"
													/>
												</div>
												<Text as="h2">
													{item.title}
												</Text>
											</div>
										</IndexTable.Cell>
										<IndexTable.Cell>
											<div
												style={{
													display: "flex",
													alignItems: "center",
												}}
											>
												{item.selectedReels.length >
													0 ? (
													<div
														style={{
															display: "flex",
															alignItems:
																"center",
															textDecoration:
																"underline",
															textUnderlineOffset:
																"4px",
														}}
													>
														Contains{" "}
														{
															item.selectedReels
																.length
														}{" "}
														Reels
													</div>
												) : (
													<div
														style={{
															display: "flex",
															gap: "10px",
															alignItems:
																"center",
														}}
													>
														{/* <div style={{ width: "30px" }}>
															<Button
																onClick={e => {
																	e.stopPropagation()
																	setIsAttachedReelPopupOpen(true)
																	setID(item.id)
																}}
																icon={UploadIcon}
															>
															</Button>
														</div> */}

														<p
															style={{
																textDecoration:
																	"underline",
																textUnderlineOffset:
																	"4px",
																color: "blue",
															}}
															onClick={e => {
																e.stopPropagation()
																setIsAttachedReelPopupOpen(
																	true
																)
																setID(item.id)
															}}
														>
															Attach Reels
														</p>
													</div>
												)}
											</div>
										</IndexTable.Cell>
										<IndexTable.Cell>
											<Button tone="critical" size="micro"
												onClick={(e) => {
													e.stopPropagation()
													handleDeletePopup(item.id)
												}}
											>
												<Icon source={DeleteIcon} />
											</Button>
											{/* <div
												style={{
													cursor: "pointer",
													display: "flex",
													justifyContent: "end",
													marginRight: "1rem",
												}}
											>
												<Popover
													active={
														activePopoverId ===
														item.id
													}
													activator={
														<div
															onClick={e => {
																e.stopPropagation()
																if (
																	selectedIds &&
																	selectedIds.length >
																	0
																) {
																} else {
																	toggleActive(
																		item.id
																	)
																}
															}}
														>
															<Icon
																source={
																	MenuVerticalIcon
																}
																tone="base"
															/>
														</div>
													}
													autofocusTarget="first-node"
													onClose={() =>
														setActivePopoverId(null)
													}
												>
													<ActionList
														actionRole="menuitem"
														items={[
															{
																content: "Edit",
																icon: EditIcon,
																onAction: () =>
																	navigate(
																		`/widgets/productpage/edit_product/${item.id}`
																	),
															},
															...(item
																.selectedReels
																.length > 0
																? [
																	{
																		content:
																			"Remove Reels",
																		icon: DeleteIcon,
																		onAction:
																			() =>
																				handleDeletePopup(
																					item.id
																				),
																	},
																]
																: []),
														]}
													/>
												</Popover>
											</div> */}
										</IndexTable.Cell>
									</IndexTable.Row>
								))
								: null}
						</IndexTable>
					</Card>
				</div>
			</BlockStack>
			<AttachedReelPopup
				reels={reels}
				isAttachedReelPopupOpen={isAttachedReelPopupOpen}
				setIsAttachedReelPopupOpen={setIsAttachedReelPopupOpen}
				onSelectionChange={handleSelectedReels}
				initialSelectedIds={initialSelectedIds}
				setPassData={setPassData}
				initialSelectedReels={selectedReels}
				reelPagination={reelPagination}
				getReels={getReels}
			/>

			{isDeletePopupOpen && <DeletePopup />}
		</Page>
	)
}

export default ProductList
