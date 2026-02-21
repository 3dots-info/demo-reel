// React Imports
import React, { useEffect, useState, useRef, useCallback } from "react"

// Shopify Imports
import {
	Autocomplete,
	Button,
	Card,
	Checkbox,
	Divider,
	EmptyState,
	Icon,
	InlineError,
	LegacyStack,
	RadioButton,
	Select,
	Spinner,
	Tag,
	Text,
	TextField, ButtonGroup, Page, Box, InlineStack,
	BlockStack,
	Tooltip,
	Grid
} from "@shopify/polaris"

// Icons
import { DeleteIcon, PlusIcon, DragHandleIcon, AlertCircleIcon, ViewIcon } from "@shopify/polaris-icons"
import TechLifeMedia from "../../../assets/TechLifeMedia.png"

// Third Party Imports
import { useNavigate, useParams } from "react-router-dom"
import { DndProvider, useDrag, useDrop } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';

// Custom Comonent
import { useShop } from "../../../services/ShopContext"
import useApi from "../../../CustComponent/Api"
import {
	handleErrorResponse, useToastHandler
} from "../../../services/ApiMesaageHandling"
import AttachedReelPopup from "../PlayList/AttachedReelPopup"
import AttachedProductPop from "./AttachedProductPop"
import AttachedCollectionPop from "./AttachedCollectionPop"

// Image
import placeholderimage from "../../../assets/placeholderimage.png"
import { debounce } from "lodash"
import ReelPopProduct from "./ReelPopProduct"
import { ReelViewer } from "../../../CustComponent/ReelViewer"

const ItemType = 'REEL';

const AddEditReelPops = () => {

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
	const { id } = useParams()
	const navigate = useNavigate()
	const shopName = useShop()
	const showToast = useToastHandler();
	const { Apicall } = useApi()
	
	// State
	const [isAttachedReelPopupOpen, setIsAttachedReelPopupOpen] =
		useState(false)
	const [selectedReels, setSelectedReels] = useState([])
	const [reels, setReels] = useState([])
	const [reelPagination, setReelPagination] = useState({})
	const [isAttachedProductPopupOpen, setIsAttachedProductPopupOpen] =
		useState(false)
	const [selectedProducts, setSelectedProducts] = useState([])
	const [product, setProduct] = useState([])
	const [pageProduct, setPageProduct] = useState(1)
	const [productPagination, setProductPagination] = useState({})
	const [selectedProCollection, setSelectedProCollection] = useState([])
	const [isAttachedCollectionPopupOpen, setIsAttachedCollectionPopupOpen] =
		useState(false)
	const [selectedCollection, setSelectedCollection] = useState([])
	const [collection, setCollection] = useState([])
	const [collectionPagination, setCollectionPagination] = useState({})
	const [loading, setLoading] = useState("")
	const [selectedPages, setSelectedPages] = useState(["Home Page"])
	const [productPlaylist, setProductPlaylist] = useState({
		playlist: "specificProduct",
	})
	const [collectionPage, setCollectionPage] = useState({
		collection: "specificCollection",
	})
	const [currentType, setCurrentType] = useState("")
	const [formData, setFormData] = useState({
		priority: "1",
		displayDevice : "Both",
		isFullVideoVisible: true
	})
	const [checkBox, setCheckBox] = useState(false)
	const [dropDownPage, setDropDownPage] = useState([])
	const [pageData, setPageData] = useState([])
	const [searchQuery, setSearchQuery] = useState("");
	const [productSearchQuery, setProductSearchQuery] = useState("");

	const getReels = async (page = 1, search = "", sort_by = "") => {
		try {
			const { data, status } = await Apicall(
				`reels-library/attach-reels-list/?shop=${shopName}&page=${page}&search=${search}&sortBy=${sort_by}`,
				"GET"
			)
			if (status) {
				setReels(data?.data)
				setReelPagination(data?.pagination)
			}
		} catch (error) {
			setReels([])
		}
	}

	const getProduct = async (isNext = true, cursor = null) => {
		setLoading("product");
		try {
			let cursorName = null;
			if (isNext) cursorName = "after"
			else cursorName = "before"

			let query = `products/all-products?shop=${shopName}&limit=10`;
			if (cursor) query += `&${cursorName}=${cursor}`;
			if (productSearchQuery) query += `&search=${productSearchQuery}`;

			const { data, status } = await Apicall(query, "GET");

			if (status) {
				setProduct(data?.data || [])
				setProductPagination(data?.pagination || [])
			}
		} catch (error) {
			setProduct([])
		} finally {
			setLoading("");
		}
	}

	const debouncedProductSearch = useCallback(debounce(() => {
		setProductPagination({});
		getProduct();
	}, 1000), [productSearchQuery]);

	useEffect(() => {
		if (isAttachedProductPopupOpen && productSearchQuery) {
			debouncedProductSearch();
			return () => debouncedProductSearch.cancel();
		} else if (isAttachedProductPopupOpen && !productSearchQuery) {
			setProductPagination({});
			getProduct();
		}
	}, [productSearchQuery, isAttachedProductPopupOpen]);

	const getCollections = async (isNext = true, cursor = null) => {
		setLoading("collection");
		try {
			let cursorName = null;
			if (isNext) cursorName = "after"
			else cursorName = "before"

			let query = `products/collections?shop=${shopName}&limit=10`;
			if (cursor) query += `&${cursorName}=${cursor}`;
			if (searchQuery) query += `&search=${searchQuery}`;

			const { data, status } = await Apicall(query, "GET");

			if (status) {
				setCollection(data?.data || [])
				setCollectionPagination(data.pagination || [])
			}
		} catch (error) {
			setCollection([])
		} finally {
			setLoading("");
		}
	}
	
	const debouncedSearch = useCallback(debounce(() => {
		setCollectionPagination({});
		getCollections();
	}, 1000), [searchQuery]);

	useEffect(() => {
		if (isAttachedCollectionPopupOpen && searchQuery) {
			debouncedSearch();
			return () => debouncedSearch.cancel();
		} else if (isAttachedCollectionPopupOpen && !searchQuery) {
			setCollectionPagination({});
			getCollections();
		}
	}, [searchQuery, isAttachedCollectionPopupOpen]);

	useEffect(() => {
		const fetchReelPop = async () => {
			try {
				if (!id) return
				setLoading("reelPop")

				// const { data, status, error } = await Apicall(
				// 	`reels-library/attach-reels-list/?shop=${shopName}`,
				// 	"GET"
				// )
				// if (status) {
				// 	setReels(data?.data)
				// } else {
				// 	setReels([])
				// 	handleErrorResponse(error)
				// 	return
				// }

				const { data: res } = await Apicall(
					`reel-pops/get-reelpops-id/${id}`,
					"GET"
				)

				setFormData({
					title: res.data.title || "",
					priority: res.data.priority || "1",
					displayDevice : res.data.displayDevice || "Both",
					isFullVideoVisible : res.data.isFullVideoVisible
				})
				setSelectedPages(res.data.displayOn)

				setProductPlaylist({
					playlist: res.data.productPage.playlist,
				})
				setCollectionPage({
					collection: res.data.collectionPage.collection,
				})

				setDropDownPage(res.data.otherPage || [])
				res.data.otherPage.length > 0 && setCheckBox(true)

				// const selectReels = res.data.selectedReels
				// 	.map(id => data.data.find(reel => reel._id === id))
				// 	.filter(Boolean)
				setSelectedReels(res.data.selectedReels || [])

				const selectProduct = res.data.productPage.selectProductId
				setSelectedProducts(selectProduct || [])

				const selectProCollection =
					res.data.productPage.selectCollectionId
				setSelectedProCollection(selectProCollection || [])

				const selectCollection =
					res.data.collectionPage.selectCollectionId
				setSelectedCollection(selectCollection || [])
			} catch (error) {
				handleErrorResponse(error)
			} finally {
				setLoading("")
			}
		}

		fetchReelPop()
	}, [id])

	const getPageData = async () => {
		try {
			const { data, status } = await Apicall(
				`change-product-staus/shopify-pages?shop=${shopName}`,
				"GET"
			)
			if (status) {
				setPageData(data?.pages)
			}
		} catch (error) {
			setPageData([])
		}
	}

	useEffect(() => {
		getPageData()
	}, [checkBox])

	const handleFormChange = (value, name) => {
		setFormData({ ...formData, [name]: value })
	}

	const handleProduct = (value, key) => {
		setProductPlaylist({ ...productPlaylist, [key]: value })
	}

	const handleCollection = (value, key) => {
		setCollectionPage({ ...collectionPage, [key]: value })
	}

	// Reels Selections
	const showAddReelPopup = () => {
		setIsAttachedReelPopupOpen(true)
	}
	const removeReel = id => {
		setSelectedReels(prev => prev.filter(reel => reel._id !== id))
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

	// Product Selections
	const showAddProduct = () => {
		setIsAttachedProductPopupOpen(true)
	}
	const removeProduct = id => {
		setSelectedProducts(prev => prev.filter(product => product.id !== id))
	}
	const initialProductIds = selectedProducts.map(product => product.id)
	const handleSelectedProduct = product => {
		setSelectedProducts(prevReels => {
			const updatedReels = product.filter(
				reel => !prevReels.some(prevReel => prevReel.id === reel.id)
			)

			const remainingReels = prevReels.filter(prevReel =>
				product.some(reel => reel.id === prevReel.id)
			)

			return [...remainingReels, ...updatedReels]
		})
	}

	// Collection Selections
	const showPopup = type => {
		setCurrentType(type)
		setIsAttachedCollectionPopupOpen(true)
	}
	const handleSelectionChange = selectedItems => {
		if (currentType === "proCollection") {
			updateSelectedItems(
				selectedProCollection,
				setSelectedProCollection,
				selectedItems
			)
		} else if (currentType === "collection") {
			updateSelectedItems(
				selectedCollection,
				setSelectedCollection,
				selectedItems
			)
		}
	}
	const updateSelectedItems = (prevSelected, setSelected, selectedItems) => {
		const updatedItems = selectedItems.filter(
			item => !prevSelected.some(prevItem => prevItem.id === item.id)
		)

		const remainingItems = prevSelected.filter(prevItem =>
			selectedItems.some(item => item.id === prevItem.id)
		)

		setSelected([...remainingItems, ...updatedItems])
	}
	const removeItem = (type, id) => {
		if (type === "proCollection") {
			setSelectedProCollection(prev =>
				prev.filter(item => item.id !== id)
			)
		} else if (type === "collection") {
			setSelectedCollection(prev => prev.filter(item => item.id !== id))
		}
	}
	const getInitialSelectedIds = () => {
		return currentType === "proCollection"
			? selectedProCollection.map(item => item.id)
			: selectedCollection.map(item => item.id)
	}

	const initialProCollectionIds = selectedProCollection.map(item => item.id)
	const initialCollectionIds = selectedCollection.map(item => item.id)

	// Submit Form
	const handleSubmit = async () => {
		const passData = {
			title: formData.title,
			displayOn: selectedPages,
			otherPage: dropDownPage,
			priority: formData.priority,
			displayDevice : formData.displayDevice,
			isFullVideoVisible : formData.isFullVideoVisible,
			selectedReels: initialSelectedIds,
			...(selectedPages.includes("Product Page") && {
				productPage: {
					playlist: productPlaylist.playlist,
					...(productPlaylist.playlist === "specificProduct" && {
						selectProductId: initialProductIds,
					}),
					...(productPlaylist.playlist === "allProductCollection" && {
						selectCollectionId: initialProCollectionIds,
					}),
				},
			}),
			...(selectedPages.includes("Collection Page") && {
				collectionPage: {
					collection: collectionPage.collection,
					...(collectionPage.collection === "specificCollection" && {
						selectCollectionId: initialCollectionIds,
					}),
				},
			}),
		}

		setLoading("submit")
		try {
			const { data, status, error } = id
				? await Apicall(
						`reel-pops/update/${id}?shop=${shopName}`,
						"PUT",
						passData
					)
				: await Apicall(
						`reel-pops/create?shop=${shopName}`,
						"POST",
						passData
					)

			if (status) {
				showToast(data.message)
				setTimeout(() => {
					setSelectedReels([])
					navigate("/widgets/reelpops")
					setFormData([])
				}, 500)
			} else {
				showToast(error, true)
			}
		} catch (error) {
			showToast(error, true)
		} finally {
			setLoading("")
		}
	}

	const handleCheckboxChange = (label, isChecked) => {
		setSelectedPages(prev =>
			isChecked ? [...prev, label] : prev.filter(page => page !== label)
		)
	}

	const handleTagRemove = tag => {
		setDropDownPage(prev => prev.filter(selectedTag => selectedTag !== tag))
	}

	const selectedTagMarkup = dropDownPage.map(option => {
		const tagLabel =
			pageData.find(item => item.value === option)?.label || option
		return (
			<Tag key={option} onRemove={() => handleTagRemove(option)}>
				{tagLabel}
			</Tag>
		)
	})

	const handleDisplayDeviceChange = (value) => {
		setFormData(prev => ({
			...prev,
			displayDevice: value
		}));
	};

	const moveReel = (fromIndex, toIndex) => {
		const updated = [...selectedReels];
		const [moved] = updated.splice(fromIndex, 1);
		updated.splice(toIndex, 0, moved);
		setSelectedReels(updated);
	};

	return (
		<div>
			<Page title={id ? formData.title : "Reel Pops"} backAction={{onAction : () => navigate(id ? "/widgets/reelpops" : "/widgets")}}>
				<Card padding={0}>
					<Grid>
						<Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 2, lg: 4, xl: 4 }}>
							<div
								style={{
									height: "calc(100vh - 200px)",
									padding: "16px",
									backgroundColor: "#F3F3F3",
									display: "flex",
									flexDirection: "column",
									gap: "1rem",
									overflowY: "auto",
									scrollbarWidth: "thin",
								}}
							>
								<TextField
									label="Title"
									type="text"
									autoComplete="title"
									placeholder="Enter Reel pops Title"
									value={formData.title}
									onChange={value =>
										handleFormChange(value, "title")
									}
									maxLength={30}
									showCharacterCount
								/>
								<div
									className="padding-top-bottom-12 d-flex flex-direction"
									style={{ rowGap: "16px" }}
								>
									<Text as="p">Display on</Text>
									<Card>
										<div
											className="d-flex flex-direction"
											style={{
												gap: "10px",
												marginBottom: "8px",
											}}
										>
											<Checkbox
												label="Home Page"
												checked={selectedPages.includes(
													"Home Page"
												)}
												onChange={checked =>
													handleCheckboxChange(
														"Home Page",
														checked
													)
												}
												disabled={loading === "reelPop"}
											/>
											<Checkbox
												label="Collection Page"
												checked={selectedPages.includes(
													"Collection Page"
												)}
												onChange={checked =>
													handleCheckboxChange(
														"Collection Page",
														checked
													)
												}
												disabled={loading === "reelPop"}
											/>
											<Checkbox
												label="Product Page"
												checked={selectedPages.includes(
													"Product Page"
												)}
												onChange={checked =>
													handleCheckboxChange(
														"Product Page",
														checked
													)
												}
												disabled={loading === "reelPop"}
											/>
										</div>
										<div
											style={{
												display: "flex",
												flexDirection: "column",
												gap: "0.5rem",
											}}
										>
											<Divider />
											<Checkbox
												label="Other Page"
												checked={checkBox}
												onChange={e => {
													setCheckBox(e)
													e === false &&
														setDropDownPage([])
												}}
											/>
											{checkBox && (
												<div>
													{pageData.length === 0 ? (
														<InlineError
															message="No Other Page Found"
															fieldID=""
														/>
													) : (
														<LegacyStack vertical>
															<Autocomplete
																allowMultiple
																options={pageData.map(
																	v => ({
																		value: v.title,
																		label: v.title,
																	})
																)}
																selected={
																	dropDownPage
																}
																textField={
																	<Autocomplete.TextField
																		placeholder="Select Display Page"
																		ariaAutocomplete={
																			false
																		}
																	/>
																}
																onSelect={selected =>
																	setDropDownPage(
																		selected
																	)
																}
															/>
															<div>
																{selectedTagMarkup.length >
																	0 && (
																	<LegacyStack>
																		{
																			selectedTagMarkup
																		}
																	</LegacyStack>
																)}
															</div>
														</LegacyStack>
													)}
												</div>
											)}
										</div>
									</Card>
								</div>
							
								<div className="padding-top-bottom-12 d-flex flex-direction"
									style={{ rowGap: "16px" }}
								>
									<Text as="p">On which device would you like to display Reel Pop?</Text>
									<ButtonGroup variant="segmented" fullWidth>
										<Button
												variant={formData?.displayDevice === "Mobile" ? "primary" : "secondary"}
											onClick={() =>
												handleDisplayDeviceChange("Mobile")
											}
										>
											<div
												style={{
													display: "flex",
													columnGap: "6px",
													alignItems: "center",
												}}
											>
												Mobile
											</div>
										</Button>
										<Button
												variant={formData?.displayDevice === "Desktop" ? "primary" : "secondary"}
											onClick={() =>
												handleDisplayDeviceChange("Desktop")
											}
										>
											<div
												style={{
													display: "flex",
													columnGap: "6px",
													alignItems: "center",
												}}
											>
												Desktop
											</div>
										</Button>
										<Button
											variant={formData?.displayDevice === "Both" ? "primary" : "secondary"}
											onClick={() =>
												handleDisplayDeviceChange("Both")
											}
										>
											<div
												style={{
													display: "flex",
													columnGap: "6px",
													alignItems: "center",
												}}
											>
												Both
											</div>
										</Button>
									</ButtonGroup>
								</div>

								<BlockStack gap={200}>
									<InlineStack gap={100}>
										<Text as="p">Choose a display option for your Reel Pop</Text>
										<Tooltip width="wide" 
											content={
												<ul>
													<li>
														<strong>Full:</strong>The full-length videos will be displayed, offering a complete viewing experience.
													</li>
													<li>
														<strong>Short:</strong>A condensed version of the videos will be shown, allowing for faster loading and a quicker user experience.
													</li>
												</ul>
											}
										>
											<Icon source={AlertCircleIcon} tone="base" />
										</Tooltip>
									</InlineStack>
									<ButtonGroup variant="segmented" fullWidth>
										<Button
											variant={formData?.isFullVideoVisible === true ? "primary" : "secondary"}
											onClick={() =>
												handleFormChange(true, "isFullVideoVisible")
											}
										>
											Full
										</Button>
										<Button
											variant={formData?.isFullVideoVisible === false ? "primary" : "secondary"}
											onClick={() =>
												handleFormChange(false, "isFullVideoVisible")
											}
										>
											Short
										</Button>
									</ButtonGroup>
								</BlockStack>

								{selectedPages.includes("Product Page") && (
									<div
										style={{
											display: "flex",
											flexDirection: "column",
											gap: "10px",
										}}
									>
										<Text>
											On which products would you like to show
											this playlist?
										</Text>
										<div
											style={{
												border: "1px solid gray",
												borderRadius: "8px",
												padding: "10px",
											}}
										>
											<RadioButton
												label="Specific products"
												name="products"
												checked={
													productPlaylist.playlist ===
													"specificProduct"
												}
												onChange={() =>
													handleProduct(
														"specificProduct",
														"playlist"
													)
												}
											/>
											<div style={{ marginTop: "5px" }}>
												<RadioButton
													label="All products from collections"
													name="Category"
													checked={
														productPlaylist.playlist ===
														"allProductCollection"
													}
													onChange={() =>
														handleProduct(
															"allProductCollection",
															"playlist"
														)
													}
												/>
											</div>
											<div style={{ marginTop: "5px" }}>
												<RadioButton
													label="All products"
													name="all_products"
													checked={
														productPlaylist.playlist ===
														"allProduct"
													}
													onChange={() =>
														handleProduct(
															"allProduct",
															"playlist"
														)
													}
												/>
											</div>
										</div>
										{productPlaylist.playlist ===
											"specificProduct" && (
											<div style={{ width: "117px" }}>
												<Button
													variant="primary"
													onClick={showAddProduct}
												>
													Select Products
												</Button>
											</div>
										)}
										{productPlaylist.playlist ===
											"specificProduct" && (
											<div
												style={{
													display: "flex",
													flexWrap: "wrap",
													gap: "8px",
												}}
											>
												{selectedProducts.length > 0 &&
													selectedProducts.map(
														(product, i) => (
															<div
																style={{
																	position:
																		"relative",
																	display:
																		"inline-block",
																	width: "68px",
																}}
															>
																<img
																	src={
																		product.imageUrl
																	}
																	alt="Example"
																	style={{
																		width: "100%",
																		borderRadius:
																			"4px",
																	}}
																/>
																<button
																	style={{
																		position:
																			"absolute",
																		top: "-8px",
																		right: "-8px",
																		backgroundColor:
																			"black",
																		color: "#fff",
																		border: "none",
																		borderRadius:
																			"50%",
																		width: "20px",
																		height: "20px",
																		cursor: "pointer",
																		fontSize:
																			"12px",
																		lineHeight:
																			"20px",
																		textAlign:
																			"center",
																		padding: 0,
																	}}
																	onClick={() =>
																		removeProduct(
																			product.id
																		)
																	}
																>
																	X
																</button>
															</div>
														)
													)}
											</div>
										)}
										{productPlaylist.playlist ===
											"allProductCollection" && (
											<div style={{ width: "127px" }}>
												<Button
													variant="primary"
													onClick={() =>
														showPopup("proCollection")
													}
												>
													Select Collecttion
												</Button>
											</div>
										)}
										{productPlaylist.playlist ===
											"allProductCollection" && (
											<div
												style={{
													display: "flex",
													flexWrap: "wrap",
													gap: "8px",
												}}
											>
												{selectedProCollection.length > 0 &&
													selectedProCollection.map(
														(collection, i) => (
															<div
																style={{
																	position:
																		"relative",
																	display:
																		"inline-block",
																	width: "68px",
																}}
															>
																<img
																	src={
																		collection.image ===
																		null
																			? placeholderimage
																			: collection
																					.image
																					?.src
																	}
																	alt="Example"
																	style={{
																		width: "100%",
																		borderRadius:
																			"4px",
																	}}
																/>
																<button
																	style={{
																		position:
																			"absolute",
																		top: "-8px",
																		right: "-8px",
																		backgroundColor:
																			"black",
																		color: "#fff",
																		border: "none",
																		borderRadius:
																			"50%",
																		width: "20px",
																		height: "20px",
																		cursor: "pointer",
																		fontSize:
																			"12px",
																		lineHeight:
																			"20px",
																		textAlign:
																			"center",
																		padding: 0,
																	}}
																	onClick={() =>
																		removeItem(
																			"proCollection",
																			collection.id
																		)
																	}
																>
																	X
																</button>
															</div>
														)
													)}
											</div>
										)}
									</div>
								)}
								{selectedPages.includes("Collection Page") && (
									<div
										style={{
											display: "flex",
											flexDirection: "column",
											gap: "10px",
										}}
									>
										<Text>
											On which collection page would you like
											to show this section?
										</Text>
										<div
											style={{
												border: "1px solid gray",
												borderRadius: "8px",
												padding: "10px",
											}}
										>
											<RadioButton
												label="Specific collection pages"
												name="Specificcollection"
												checked={
													collectionPage.collection ===
													"specificCollection"
												}
												onChange={() =>
													handleCollection(
														"specificCollection",
														"collection"
													)
												}
											/>
											<div style={{ marginTop: "5px" }}>
												<RadioButton
													label="All collection Pages"
													name="collection"
													checked={
														collectionPage.collection ===
														"allCollection"
													}
													onChange={() =>
														handleCollection(
															"allCollection",
															"collection"
														)
													}
												/>
											</div>
										</div>
										{collectionPage.collection ===
											"specificCollection" && (
											<div style={{ width: "127px" }}>
												<Button
													variant="primary"
													onClick={() =>
														showPopup("collection")
													}
												>
													Select Collecttion
												</Button>
											</div>
										)}
										{collectionPage.collection ===
											"specificCollection" && (
											<div
												style={{
													display: "flex",
													flexWrap: "wrap",
													gap: "8px",
												}}
											>
												{selectedCollection.length > 0 &&
													selectedCollection.map(
														(collection, i) => (
															<div
																style={{
																	position:
																		"relative",
																	display:
																		"inline-block",
																	width: "68px",
																}}
																key={i}
															>
																<img
																	src={
																		collection.image ===
																		null
																			? placeholderimage
																			: collection
																					.image
																					?.src
																	}
																	alt="Example"
																	style={{
																		width: "100%",
																		borderRadius:
																			"4px",
																	}}
																/>
																<button
																	style={{
																		position:
																			"absolute",
																		top: "-8px",
																		right: "-8px",
																		backgroundColor:
																			"black",
																		color: "#fff",
																		border: "none",
																		borderRadius:
																			"50%",
																		width: "20px",
																		height: "20px",
																		cursor: "pointer",
																		fontSize:
																			"12px",
																		lineHeight:
																			"20px",
																		textAlign:
																			"center",
																		padding: 0,
																	}}
																	onClick={() =>
																		removeItem(
																			"collection",
																			collection.id
																		)
																	}
																>
																	X
																</button>
															</div>
														)
													)}
											</div>
										)}
									</div>
								)}
								<Select
									label="Priority"
									options={[
										{ label: "1", value: "1" },
										{ label: "2", value: "2" },
										{ label: "3", value: "3" },
										{ label: "4", value: "4" },
										{ label: "5", value: "5" },
									]}
									value={formData.priority}
									onChange={value =>
										handleFormChange(value, "priority")
									}
								/>
							</div>
						</Grid.Cell>
						<Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 4, lg: 8, xl: 8 }}>
							<div
								style={{
									height: "calc(100vh - 200px)",
									padding: "16px",
									height: "calc(100vh - 200px)",
									overflowY: "auto",
									scrollbarWidth: "none",
								}}
							>
								{loading === "reelPop" ? (
									<div
										style={{
											width: "100%",
											height: "100%",
											display: "flex",
											justifyContent: "center",
											alignItems: "center",
										}}
									>
										<Spinner
											accessibilityLabel="Spinner example"
											size="large"
										/>
									</div>
								) : (
									<>
										{selectedReels.length > 0 ? (
											<>
												<div
													style={{
														display: "flex",
														justifyContent: "end",
														marginBottom: "12px",
													}}
													onClick={showAddReelPopup}
												>
													<Button>Add Reels</Button>
												</div>
												<DndProvider backend={HTML5Backend}>
													<Box borderColor="border" borderWidth="025" borderRadius="200">
														{selectedReels.map((reel, index) => (
															<DraggableReel
																key={reel._id}
																reel={reel}
																index={index}
																moveReel={moveReel}
																removeReel={removeReel}
															/>
														))}
													</Box>
												</DndProvider>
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
													heading="Attach Reel to this Reel Pop"
													image={TechLifeMedia}
												>
													<Button
														variant="primary"
														onClick={showAddReelPopup}
													>
														<div
															style={{
																display: "flex",
																alignItems:
																	"center",
																columnGap: "2px",
															}}
														>
															<Icon
																source={PlusIcon}
																tone="base"
															/>{" "}
															Attach Reel
														</div>
													</Button>
												</EmptyState>
											</div>
										)}
									</>
								)}
							</div>
						</Grid.Cell>
					</Grid>
					<div
						style={{
							display: "flex",
							justifyContent: "end",
							padding: "10px 16px",
							borderTop: "1px solid #e3e3e3",
						}}
					>
						<Button
							variant="primary"
							onClick={handleSubmit}
							loading={loading === "submit"}
							disabled={loading === "submit"}
						>
							{id ? "Update" : "Save"}
						</Button>
					</div>
				</Card>
			</Page>

			{/* Reels Pops */}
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

			{/* Products Pops */}
			<ReelPopProduct
				loading={loading}
				reels={product}
				getProduct={getProduct}
				productPagination={productPagination}
				setProductPagination={setProductPagination}
				isAttachedProductPopupOpen={isAttachedProductPopupOpen}
				setIsAttachedProductPopupOpen={setIsAttachedProductPopupOpen}
				onSelectionChange={handleSelectedProduct}
				initialSelectedIds={initialProductIds}
				productSearchQuery={productSearchQuery}
				setProductSearchQuery={setProductSearchQuery}
			/>

			{/* Collections Pops */}
			<AttachedCollectionPop
				loading={loading}
				collection={collection}
				setCollection={setCollection}
				getCollections={getCollections}
				collectionPagination={collectionPagination}
				setCollectionPagination={setCollectionPagination}
				isAttachedCollectionPopupOpen={isAttachedCollectionPopupOpen}
				setIsAttachedCollectionPopupOpen={setIsAttachedCollectionPopupOpen}
				onSelectionChange={handleSelectionChange}
				initialSelectedIds={getInitialSelectedIds()}
				searchQuery={searchQuery}
				setSearchQuery={setSearchQuery}
			/>
		</div>
	)
}

export default AddEditReelPops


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
