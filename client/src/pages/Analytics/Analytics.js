// React Imports
import React, { useState, useEffect, useCallback } from "react"

// Shopify Imports
import {
	Grid,
	Card,
	Text,
	Icon,
	IndexTable,
	EmptyState,
	InlineStack,
	BlockStack, Thumbnail,
	Popover,
	Button,
	DatePicker,
	Box,
	Tooltip,
	Page,
	SkeletonBodyText,
	Banner,
	SkeletonPage,
	Layout,
	SkeletonDisplayText
} from "@shopify/polaris"
import {
	PlayIcon,
	CartDownIcon,
	CartIcon,
	CursorIcon,
	ArrowUpIcon,
	ViewIcon,
	ReceiptDollarIcon,
	CalendarIcon, ArrowDownIcon
} from "@shopify/polaris-icons"

// Third Party Imports
import Chart from "react-apexcharts"

// Custom Component
import { useShop } from "../../services/ShopContext"
import { getCurrencySymbols } from "../../services/helper"
import { handleErrorResponse } from "../../services/ApiMesaageHandling"
import { DateRangePicker } from "../../CustComponent/DateRangePicker";

// Css
import "../../App.css"
import { useNavigate } from "react-router-dom"
import { usePlan } from "../../services/PlanContext"

const Analytics = () => {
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
	const shopName = useShop()
	const backendBaseUrl = process.env.REACT_APP_API_URL

	// State
	const [totalAnalytics, setTotalAnalytics] = useState({})
	const [tableData, setTableData] = useState([])
	const [orderData, setOrderData] = useState([])
	const [saltesData, setSaltesData] = useState([])
	const [currency_format, setCurrency_format] = useState("")
	const [popoverActive, setPopoverActive] = useState(false)
	const [loading, setLoading] = useState("")
	const navigate = useNavigate();
	const { selectedPlans } = usePlan()
	const [{ month, year }, setDate] = useState({
		month: new Date().getMonth(),
		year: new Date().getFullYear(),
	})

	const [dateRange, setDateRange] = useState({
        start: new Date(),
        end: new Date()
    });

    const handleDateRangeSelect = ({ start, end }) => {
        setDateRange({ start, end });
        console.log('Start Date:', start, 'End Date:', end);
    };

	const getCurrentDate = () => new Date()
	const getSevenDaysBackDate = () => {
		const date = new Date()
		date.setDate(date.getDate() - 6)
		return date
	}
	const [selectedDates, setSelectedDates] = useState({
		start: getSevenDaysBackDate(),
		end: getCurrentDate(),
	})

	function formatDate(date) {
		const year = date.getFullYear()
		const month = String(date.getMonth() + 1).padStart(2, "0")
		const day = String(date.getDate()).padStart(2, "0")
		return `${year}-${month}-${day}`
	}

	const [tempSelectedDates, setTempSelectedDates] = useState({
		start: formatDate(selectedDates.start),
		end: formatDate(selectedDates.end),
	})

	const fetchAnalyticsData = async () => {
		setLoading("fetchAnalytics")
		try {
		  const response = await fetch(`${backendBaseUrl}/analytics/main-analytics?shop=${shopName}`);
	  
		  if (!response.ok) {
			const errorData = await response.json();
			throw { response: { status: response.status, data: errorData }};
		  }

		  const data = await response.json();

		  setTotalAnalytics(data?.data);
		  setTableData(data?.data?.widgetData);
		  setOrderData(data?.data?.ordersData);
		  let currency_format_res = getCurrencySymbols(data.data.currency);
		  setCurrency_format(currency_format_res);	  
		} catch (error) {
		  console.error("Error fetching analytics data:", error);
		  handleErrorResponse(error);
		} finally {
			setLoading("")
		}
	};	  

	const fetchSalesGraffData = async () => {
		try {
			const response = await fetch(`${backendBaseUrl}/analytics/analytics-sales?shop=${shopName}&startDate=${dateRange.start}&endDate=${dateRange.end}`);

			if (!response.ok) {
				const errorData = await response.json();
				throw {response: { status: response.status, data: errorData }};
			}

			const data = await response.json();

			if (data) {
				setSaltesData(data?.data);
			} else {
				console.error("Invalid data format received:", data);
			}

			} catch (error) {
			console.error("Error fetching sales data:", error);
			handleErrorResponse(error);
		}
	};

	useEffect(() => {
		if(selectedPlans?.planType !== "Free Plan")	fetchAnalyticsData()
	}, [])

	useEffect(() => {
		if(selectedPlans?.planType !== "Free Plan") fetchSalesGraffData()
	}, [dateRange])

	// test
	const formatRevenue = revenue => {
		return new Intl.NumberFormat("en-US", {
			style: "currency",
			currency: "USD",
		}).format(revenue)
	}
	
	const reels_Playlist_data = saltesData?.map(data => data.playlistRevenue) || []
	const stories_data = saltesData?.map(data => data.storyRevenue) || []
	const pp_Reels_data = saltesData?.map(data => data.productPageReelRevenue) || []
	const reel_Pop_data = saltesData?.map(data => data.reelPopRevenue) || []
	const pp_Stories_data = saltesData?.map(data => data.productPageStoryRevenue) || []

	const graphDate = saltesData?.map(data => data.date) || []
	
	const SalesCharts = {
		series: [
			{
				name: "Reels Playlist",
				data: reels_Playlist_data,
			},
			{
				name: "Stories",
				data: stories_data,
			},
			{
				name: "Product Page Reels",
				data: pp_Reels_data,
			},
			{
				name: "Reel Pops",
				data: reel_Pop_data,
			},
			{
				name: "Product Page Stories",
				data: pp_Stories_data,
			},
		],
		options: {
			chart: {
				type: "area",
				height: 350,
				toolbar: {
					show: false,
				},
				zoom: {
					enabled: false,
				},
			},
			dataLabels: {
				enabled: false,
			},
			stroke: {
				curve: "smooth",
				width: 2,
				colors: [
					"rgba(225, 86, 225, 1)",
					"rgba(0, 161, 152, 1)",
					"rgba(153, 138, 0, 1)",
					"rgba(148, 116, 255, 1)",
					"rgba(181, 38, 11, 1)",
				],
			},
			legend: {
				position: "bottom",
				formatter: function (seriesName, opts) {
					const seriesValue = opts.w.globals.series[opts.seriesIndex]
					return `<span style="display: flex; flex-direction: column; color: black; margin-right: 10px; font-weight: bold">${seriesName}</span>`
					return `<span style="display: flex; flex-direction: column; color: black; margin-right: 10px; color: #616161;">${seriesName}</span>`
				},
			},
			xaxis: {
				type: "datetime",
				categories: graphDate,
				labels: {
					format: 'dd MMM yyyy',
				},
			},
			tooltip: {
				x: {
					formatter: function (value) {
						const date = new Date(value);
						return date.toLocaleDateString();
					},
				},
			},
			fill: {
				type: "gradient",
				gradient: {
					shade: "light",
					shadeIntensity: 0.4,
					opacityFrom: 0.2,
					opacityTo: 0.2,
					stops: [0, 100],
				},
				colors: [
					"rgba(225, 86, 225, 0.6)",
					"rgba(0, 161, 152, 0.6)",
					"rgba(153, 138, 0, 0.6)",
					"rgba(148, 116, 255, 0.6)",
					"rgba(181, 38, 11, 0.6)",
				  ],
			},
		},
	}

	const chartOptions = {
		series: [
			parseFloat(totalAnalytics?.appStatsOverTime?.impression) || 0.001,
			parseFloat(totalAnalytics?.appStatsOverTime?.view) || 0,
			parseFloat(totalAnalytics?.appStatsOverTime?.order) || 0,
			parseFloat(totalAnalytics?.appStatsOverTime?.addToCart) || 0,
		],
		options: {
			chart: {
				type: "donut",
			},
			labels: ["Impression", "View", "Order", "Add to cart"],
			colors: [
				"rgba(30, 199, 188, 1)",
				"rgba(197, 48, 197, 1)",
				"rgba(0, 113, 233, 1)",
				"rgba(153, 138, 0, 1)",
			],
			title: {
				show: false,
			},
			legend: {
				position: "bottom",
				formatter: function (seriesName, opts) {
					const seriesValue = opts.w.globals.series[opts.seriesIndex];
					return `<span style="display: flex; flex-direction: column; color: black; font-weight: bold;">
						${seriesName}: ${seriesValue > 0.001 ? seriesValue : 0}%
					</span>`
				},
			},
			dataLabels: {
				enabled: false,
			},
			stroke: {
				width: 5,
			},
			plotOptions: {
				pie: {
					donut: {
						size: "75%",
						labels: {
							show: true,
							total: {
								show: true,
								label: "",
								formatter: function (w) {
									const total = w.globals.seriesTotals.reduce(
										(a, b) => a + b,
										0
									)

									return `${(total).toFixed(2)}%`
								},
							},
						},
					},
				},
			},
			tooltip: {
				style: {
					fontSize: "14px",
					fontWeight: 600,
				},
			},
		},
	}

	const impressionCounts =
		totalAnalytics?.total?.last7DaysImpressions.map(item => item.count) ||
		[]
	const impressionDates =
		totalAnalytics?.total?.last7DaysImpressions.map(item => item.date) || []

	const ImpressionChart = {
		series: [
			{
				name: "Impression",
				data: impressionCounts,
			},
		],
		chart: {
			type: "area",
			height: 160,
			sparkline: {
				enabled: true,
			},
		},
		stroke: {
			curve: "smooth",
			width: 2,
		},
		fill: {
			opacity: 0.3,
		},
		xaxis: {
			categories: impressionDates,
			crosshairs: {
				width: 1,
			},
		},
		yaxis: {
			min: 0,
			labels: {
				formatter: value => Math.round(value), // Round values for better display
			},
		},
	}

	const viewsCounts =
		totalAnalytics?.total?.last7DaysViews?.map(item => item.count) || []
		
	const viewsDates =
		totalAnalytics?.total?.last7DaysViews?.map(item => item.date) || []

	const ViewChartOptions = {
		series: [
			{
				name: "Views",
				data: viewsCounts,
			},
		],
		chart: {
			type: "bar",
			height: 130,
			sparkline: {
				enabled: true,
			},
		},
		plotOptions: {
			bar: {
				borderRadius: 0,
				columnWidth: "20%",
			},
		},
		colors: ["rgba(128, 81, 255, 1)"],
		tooltip: {
			enabled: true,
			x: {
				show: false,
			},
			y: {
				title: {
					formatter: () => "",
				},
			},
			marker: {
				show: false,
			},
		},
		xaxis: {
			categories: viewsDates,
			crosshairs: {
				width: 2,
			},
		},
	}

	const orderCounts =
		totalAnalytics?.total?.last7DaysOrders?.map(item => item.count) || []
	const orderDates =
		totalAnalytics?.total?.last7DaysOrders?.map(item => item.date) || []

	const OrdersChart = {
		series: [
			{
				name: "Order",
				data: orderCounts
			},
		],
		chart: {
			type: "bar",
			height: 350,
			stacked: true,
			toolbar: {
				show: false,
			},
			sparkline: {
				enabled: true,
			},
		},
		stroke: {
			width: 1,
			colors: ["#fff"],
		},
		plotOptions: {
			bar: {
				horizontal: false,
				columnWidth: "20%",
			},
		},
		xaxis: {
			categories: orderDates,
			crosshairs: {
				width: 1,
			},
		},
		yaxis: {
			axisBorder: { show: false },
			axisTicks: { show: false },
			labels: { show: false },
		},
		fill: {
			opacity: 1,
		},
		colors: ["rgba(0, 148, 213, 1)", "rgba(197, 48, 197, 1)"],
		legend: {
			show: false,
		},
	}

	const revenueCounts =
		totalAnalytics?.total?.last7DaysRevenues?.map(item => item.count) || []
	const revenueDates =
		totalAnalytics?.total?.last7DaysRevenues?.map(item => item.date) || []

	const RevenueChart = {
		series: [
			{
				name: "Revenue",
				data: revenueCounts,
			},
		],
		chart: {
			type: "area",
			height: 160,
			sparkline: {
				enabled: true,
			},
			dropShadow: {
				enabled: true,
				color: "#28a745",
				opacity: 0.1,
				blur: 5,
				top: 2,
				left: 2,
			},
		},
		stroke: {
			// curve: "smooth",
			width: 2,
			colors: ["#28a745"],
		},
		fill: {
			opacity: 0.1,
			colors: ["#28a745"],
		},
		xaxis: {
			categories: revenueDates,
			crosshairs: {
				width: 1,
			},
		},
		yaxis: {
			min: 0,
		},
	}

	const EngagementsCharts = {
		series: [
			parseFloat(totalAnalytics?.engagement?.impression) || 0.001,
			parseFloat(totalAnalytics?.engagement?.visitor) || 0,
		],
		options: {
			chart: {
				type: "donut",
			},
			labels: ["Impression", "Visitors Engaged"],
			colors: ["rgba(197, 48, 197, 1)", "rgba(0, 113, 233, 1)"],
			title: {
				show: false,
			},
			legend: {
				position: "right",
				formatter: function (seriesName, opts) {
					const seriesValue = opts.w.globals.series[opts.seriesIndex];
					return `<span style="display: flex; flex-direction: row; align-items: center; color: black; font-weight: 700; font-size: 16px;">
						<span style="margin-right: 8px;">${seriesValue > 0.001 ? seriesValue : 0}%</span>
						<span style="font-weight: 500; font-size: 14px;">${seriesName}</span>
					</span>`
				},
			},
			dataLabels: {
				enabled: false,
			},
			stroke: {
				width: 5,
			},
			plotOptions: {
				pie: {
					donut: {
						size: "75%",
						labels: {
							show: true,
							total: {
								show: true,
								label: "",
								formatter: function (w) {
									const total = w.globals.seriesTotals.reduce( 
										(a, b) => a + b,
										0
									)

									return `${(total).toFixed(2)}%`
								},
							},
						},
					},
				},
			},
			tooltip: {
				style: {
					fontSize: "14px",
					fontWeight: 600,
				},
			},
		},
	}

	const ReelsViewCharts = {
		series: [
			totalAnalytics?.reelView?.totalReelsWatchedPercentage ?? 0.001,
			totalAnalytics?.reelView?.avgWatchTimePercentage ?? 0,
			totalAnalytics?.reelView?.totalWatchTimePercentage ?? 0,
		],
		options: {
			chart: {
				type: "donut",
			},
			labels: [
				"Avg. Reels Watched",
				"Avg. Watch Time",
				"Total watch time",
			],
			colors: [
				"rgba(30, 199, 188, 1)",
				"rgba(197, 48, 197, 1)",
				"rgba(0, 113, 233, 1)",
			],
			title: {
				show: false,
			},
			legend: {
				position: "right",
				formatter: function (seriesName, opts) {
					const seriesValue = opts.w.globals.series[opts.seriesIndex];
					return `<span style="display: flex; flex-direction: row; align-items: center; color: black; font-weight: 700; font-size: 16px;">
						<span style="margin-right: 8px;">${seriesValue > 0.001 ? seriesValue : 0}%</span>
						<span style="font-weight: 500; font-size: 14px;">${seriesName}</span>
					</span>`
				},
			},
			dataLabels: {
				enabled: false,
			},
			stroke: {
				width: 5,
			},
			plotOptions: {
				pie: {
					donut: {
						size: "75%",
						labels: {
							show: true,
							total: {
								show: true,
								label: "",
								formatter: function (w) {
									const total = w.globals.seriesTotals.reduce(
										(a, b) => a + b,
										0
									)

									return `${(total).toFixed(2)}%`
								},
							},
						},
					},
				},
			},
			tooltip: {
				style: {
					fontSize: "14px",
					fontWeight: 600,
				},
			},
		},
	}

	const togglePopoverActive = useCallback(
		() => setPopoverActive(active => !active),
		[]
	)

	const handleConfirm = () => {
		setTempSelectedDates({
			start: formatDate(selectedDates.start),
			end: formatDate(selectedDates.end),
		})
		setPopoverActive(false)
	}

	const formatDateRange = (start, end) =>
		`${formatDate(start)} - ${formatDate(end)}`

	const handleMonthChange = useCallback(
		(month, year) => setDate({ month, year }),
		[]
	)

	const resourceName1 = { singular: "order", plural: "orders" }
	const resourceName2 = { singular: "order", plural: "orders" }

	if (!totalAnalytics) {
		return <div></div>
	}

	return (
		<Page title="Reels Performance Analytics">
			<BlockStack gap={300}>
				{selectedPlans?.planType === "Free Plan" &&
					<Banner
						title="Unlock detailed analytics with premium plan"
						tone="warning"
						action={{content: 'Upgrade', onAction : () => navigate("/pricing"), variant: 'primary'}}
					>
						<p>Get detailed insights on engagement, conversions, reels and widgets. Upgrade now to access the complete data dashboard.</p>
					</Banner>
				}
				{/* Top Analytics Data */}
				<Grid>
					<Grid.Cell columnSpan={{ xs: 6, sm: 3, md: 3, lg: 3, xl: 3 }}>
						<Card sectioned padding={0}>
							<Tooltip content="Total revenue earned from all interactions via shoppable reels." dismissOnMouseOut preferredPosition="above">
								<Box padding={400}>
									<div
										style={{
											display: "flex",
											columnGap: "12px",
										}}
									>
										<Icon source={PlayIcon} tone="base" />
										<BlockStack gap={100}>
											<Text variant="headingSm" fontWeight="semibold" as="span">
												Revenue Generated
											</Text>
											<Text variant="headingSm" fontWeight="medium" as="span">
												{loading === "fetchAnalytics" ? <SkeletonBodyText lines={1} /> : (currency_format + Number(totalAnalytics?.totalRevenue || 0)?.toFixed(2))}
											</Text>
										</BlockStack>
									</div>
								</Box>
							</Tooltip>
						</Card>
					</Grid.Cell>

					<Grid.Cell columnSpan={{ xs: 6, sm: 3, md: 3, lg: 3, xl: 3 }}>
						<Card
							sectioned
							sx={{ position: "relative" }}
							padding={0}
						>
							<Tooltip content="Number of orders placed through your video interactions." dismissOnMouseOut preferredPosition="above">
								<Box padding={400}>
									<div
										style={{
											display: "flex",
											alignItems: "flex-start",
											columnGap: "10px",
										}}
									>
										<Icon source={CartDownIcon} tone="base" />
										<BlockStack gap={100}>
											<Text variant="headingSm" fontWeight="semibold" as="span">
												Total Orders Placed
											</Text>
											<Text variant="headingSm" fontWeight="medium" as="span">
												{loading === "fetchAnalytics" ? <SkeletonBodyText lines={1} /> : (totalAnalytics?.totalOrders || 0)}
											</Text>
										</BlockStack>
									</div>
								</Box>
							</Tooltip>
						</Card>
					</Grid.Cell>

					<Grid.Cell columnSpan={{ xs: 6, sm: 3, md: 3, lg: 3, xl: 3 }}>
						<Card
							sectioned
							sx={{ position: "relative" }}
							padding={0}
						>
							<Tooltip content="Percentage of views that led to orders." dismissOnMouseOut preferredPosition="above">
								<Box padding={400}>
									<div
										style={{
											display: "flex",
											alignItems: "flex-start",
											columnGap: "10px",
										}}
									>
										<Icon source={CartIcon} tone="base" />
										<BlockStack gap={100}>
											<Text variant="headingSm" fontWeight="semibold" as="span">
												Conversion Rate
											</Text>
											<Text variant="headingSm" fontWeight="medium" as="span">
												{loading === "fetchAnalytics" ? <SkeletonBodyText lines={1} /> : (totalAnalytics?.conversionRate || 0)}
											</Text>
										</BlockStack>
									</div>
								</Box>
							</Tooltip>
						</Card>
					</Grid.Cell>

					<Grid.Cell columnSpan={{ xs: 6, sm: 3, md: 3, lg: 3, xl: 3 }}>
						<Card
							sectioned
							sx={{ position: "relative" }}
							padding={0}
						>
							<Tooltip content="The average revenue per order. Useful for tracking purchasing behavior." dismissOnMouseOut preferredPosition="above">
								<Box padding={400}>
									<div
										style={{
											display: "flex",
											alignItems: "flex-start",
											columnGap: "10px",
										}}
									>
										<Icon source={ReceiptDollarIcon} tone="base" />
										<BlockStack gap={100}>
											<Text variant="headingSm" fontWeight="semibold" as="span">
												Average Order Value
											</Text>
											<Text variant="headingSm" fontWeight="medium" as="span">
												{loading === "fetchAnalytics" ? <SkeletonBodyText lines={1} /> : (currency_format + Number(totalAnalytics?.averageOrderValue || 0)?.toFixed(2))}
											</Text>
										</BlockStack>
									</div>
								</Box>
							</Tooltip>
						</Card>
					</Grid.Cell>
				</Grid>
 
				{/* Sales Chart */}
				<Card>
					<Box padding={200}>
						<InlineStack align="space-between">
							<Text variant="headingMd" fontWeight="medium" as="p">
								Daily Sales Overview
							</Text>
							<DateRangePicker value={dateRange} onDateRangeSelect={handleDateRangeSelect}/>
						</InlineStack>
					</Box>
					{/* <div
						style={{
							padding: "15px 15px 0px 10px",
							display: "flex",
							justifyContent: "space-between",
						}}
					>
						<Text variant="headingMd" fontWeight="medium" as="p">
							Daily Sales Overview
						</Text>
						<div>
							<Popover
								active={popoverActive}
								activator={
									<Button onClick={togglePopoverActive}>
										<div
											style={{
												display: "flex",
												alignItems: "center",
												columnGap: "4px",
											}}
										>
											<Icon
												source={CalendarIcon}
												tone="base"
											/>
											{formatDateRange(
												selectedDates.start,
												selectedDates.end
											)}
										</div>
									</Button>
								}
								onClose={togglePopoverActive}
								preventCloseOnChildInteraction
							>
								<div style={{ padding: "16px" }}>
									<DatePicker
										month={month}
										year={year}
										onChange={setSelectedDates}
										onMonthChange={handleMonthChange}
										selected={selectedDates}
										allowRange
									/>
									<div
										style={{
											marginTop: "16px",
											display: "flex",
											justifyContent: "flex-end",
										}}
									>
										<Button onClick={handleConfirm}>
											Confirm
										</Button>
									</div>
								</div>
							</Popover>
							<DateRangePicker value={dateRange} onDateRangeSelect={handleDateRangeSelect}/>
						</div>
					</div> */}
					<Chart
						options={SalesCharts.options}
						series={SalesCharts.series}
						type="area"
						height={358}
					/>
				</Card>

				{/* Conversion Rate &  Widget Table */}
				<Card>
						<Grid>
							{/* Conversion Rate */}
							<Grid.Cell columnSpan={{ xs: 6, sm: 3, md: 2, lg: 4, xl: 4	}}>
								<Card>
									<BlockStack gap={200}>
										<InlineStack align="space-between">
											<Text variant="headingMd" fontWeight="medium" as="p">
												Conversion Rate
											</Text>
											<Text variant="headingSm" fontWeight="medium" as="span">
												{totalAnalytics?.conversionRate}
											</Text>
										</InlineStack>
										<BlockStack gap={200}>
											<Card sectioned>
												<InlineStack gap={200}>
													<div style={{ width: '8px', height: '8px', backgroundColor: '#000', borderRadius: '50%', marginTop: '8px'}}></div>
													<BlockStack gap={100}>
														<Text variant="bodyMd" fontWeight="medium">
															Add to carts
														</Text>
														<Text variant="headingSm" fontWeight="medium" as="span">
															{totalAnalytics?.addToCart || 0}
														</Text>
													</BlockStack>
												</InlineStack>
											</Card>
											<Card sectioned>
												<InlineStack gap={200}>
													<div style={{ width: '8px', height: '8px', backgroundColor: '#000', borderRadius: '50%', marginTop: '8px'}}></div>
													<BlockStack gap={100}>
														<Text variant="bodyMd" fontWeight="medium">
															Orders
														</Text>
														<Text variant="headingSm" fontWeight="medium" as="span">
															{totalAnalytics?.totalOrders || 0}
														</Text>
													</BlockStack>
												</InlineStack>
											</Card>
											<Card sectioned>
												<InlineStack gap={200}>
													<div style={{ width: '8px', height: '8px', backgroundColor: '#000', borderRadius: '50%', marginTop: '8px'}}></div>
													<BlockStack gap={100}>
														<Text variant="bodyMd" fontWeight="medium">
															Avg Reel Order Value
														</Text>
														<Text variant="headingSm" fontWeight="medium" as="span">
															{currency_format}{totalAnalytics?.avgReelOrderValue || 0}
														</Text>
													</BlockStack>
												</InlineStack>
											</Card>
										</BlockStack>
									</BlockStack>
								</Card>
							</Grid.Cell>

							{/* Widget Table*/}
							<Grid.Cell columnSpan={{ xs: 6, sm: 3, md: 4, lg: 8, xl: 8 }}>
								<Card padding={0}>
									<BlockStack>
										<Box padding={300}>
											<Text variant="headingMd" fontWeight="medium" as="p">
												Widget
											</Text>
										</Box>
										{(selectedPlans?.planType === "Free Plan" || loading === "fetchAnalytics" ) ?
											<SkeletonPage>
												<Layout>
													<Layout.Section>
														<SkeletonBodyText lines={9} />
													</Layout.Section>
												</Layout>
											</SkeletonPage> :
											<IndexTable
												// condensed={useBreakpoints().smDown}
												resourceName={resourceName1}
												itemCount={
													tableData && tableData?.length
												}
												headings={[
													{ title: "Widget Type" },
													{ title: "Reel Impression" },
													{ title: "Reel Views" },
													{ title: "Add To Cart" },
													{ title: "Orders" },
													{ title: "Revenue" },
												]}
												selectable={false}
												emptyState={
													tableData?.length === 0 && (
														<div
															style={{
																display: "flex",
																alignItems: "center",
																justifyContent:
																	"center",
																height: "100%",
															}}
														>
															<EmptyState heading="No Widgets"></EmptyState>
														</div>
													)
												}
											>
												{tableData &&
													tableData?.map((item, index) => (
														<IndexTable.Row
															id={index}
															key={index}
															position={index}
														>
															<IndexTable.Cell>
																<div
																	style={{
																		padding:
																			"6px 0px",
																	}}
																>
																	<Text
																		variant="bodyMd"
																		fontWeight="medium"
																	>
																		{
																			item.widgetDataTitle
																		}
																	</Text>
																</div>
															</IndexTable.Cell>
															<IndexTable.Cell>
																<Text
																	variant="bodyMd"
																	fontWeight="medium"
																>
																	{item.Impressions}
																</Text>
															</IndexTable.Cell>
															<IndexTable.Cell>
																<Text
																	variant="bodyMd"
																	fontWeight="medium"
																>
																	{item.View}
																</Text>
															</IndexTable.Cell>
															<IndexTable.Cell>
																<Text
																	variant="bodyMd"
																	fontWeight="medium"
																>
																	{item.addToCart}
																</Text>
															</IndexTable.Cell>
															<IndexTable.Cell>
																<Text
																	variant="bodyMd"
																	fontWeight="medium"
																>
																	{item.Order}
																</Text>
															</IndexTable.Cell>
															<IndexTable.Cell>
																<Text
																	variant="bodyMd"
																	fontWeight="medium"
																>
																	{currency_format}
																	{item.Revenue}
																</Text>
															</IndexTable.Cell>
														</IndexTable.Row>
													))}
											</IndexTable>
										}
									</BlockStack>
								</Card>
							</Grid.Cell>
						</Grid>
				</Card>

				{/* All Charts */}
				<Grid>
					<Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 3, lg: 6, xl: 6 }}>
						<Card>
							<Text variant="headingMd" fontWeight="medium" as="p">
								Reel Interaction Breakdown
							</Text>
							<Box padding={200}>
								<Chart
									options={chartOptions.options}
									series={chartOptions.series}
									type="donut"
									height={358}
								/>
							</Box>
						</Card>
					</Grid.Cell>
					<Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 3, lg: 6, xl: 6 }}>
						<Grid>
							<Grid.Cell columnSpan={{ xs: 3, sm: 3, md: 3, lg: 6, xl: 6 }}>
								<Tooltip content="Displays data from the past 7 days">
									<Card padding={0}>
										<div style={{ padding: "5px 5px 0px 5px" }}>
											<div
												style={{
													padding: "10px 10px 0px 10px",
													display: "flex",
													justifyContent: "space-between",
												}}
											>
												<p
													style={{
														fontSize: "14px",
														fontWeight: "600",
													}}
												>
													Impressions
												</p>
												<Icon source={CursorIcon} />
											</div>
											<div
												style={{
													padding: "10px",
													display: "flex",
													justifyContent: "space-between",
												}}
											>
												<Text variant="headingSm" fontWeight="medium" as="span">
													{totalAnalytics?.total?.impressions || 0}
												</Text>
												<p
													style={{
														color: totalAnalytics?.total?.impressionChanges >= 0 ? "green" : "red",
														display: "flex",
														alignItems: "center",
														columnGap: "5px"
													}}
												>
													{totalAnalytics?.total?.impressionChanges || 0}
													<Icon source={totalAnalytics?.total?.impressionChanges >= 0 ? ArrowUpIcon : ArrowDownIcon} />
												</p>
											</div>
											<div style={{ margin: "0 -9px" }}>
												<Chart
													options={ImpressionChart}
													series={ImpressionChart.series}
													type="area"
													height={130}
												/>
											</div>
										</div>
									</Card>
								</Tooltip>
							</Grid.Cell>
							<Grid.Cell columnSpan={{ xs: 3, sm: 3, md: 3, lg: 6, xl: 6 }}>
								<Tooltip content="Displays data from the past 7 days">
									<Card padding={0}>
										<div style={{ padding: "5px 5px 0px 5px" }}>
											<div
												style={{
													padding: "10px 10px 0px 10px",
													display: "flex",
													justifyContent: "space-between",
												}}
											>
												<p
													style={{
														fontSize: "14px",
														fontWeight: "600",
													}}
												>
													View
												</p>
												<Icon source={ViewIcon} />
											</div>
											<div
												style={{
													padding: "10px",
													display: "flex",
													justifyContent: "space-between",
												}}
											>
												<Text variant="headingSm" fontWeight="medium" as="span">
													{totalAnalytics?.total?.views || 0}
												</Text>
												<p
													style={{
														color: totalAnalytics?.total?.viewChanges >= 0 ? "green" : "red",
														display: "flex",
														alignItems: "center",
														columnGap: "5px"
													}}
												>
													{totalAnalytics?.total?.viewChanges || 0}
													<Icon source={totalAnalytics?.total?.viewChanges >= 0 ? ArrowUpIcon : ArrowDownIcon} />
												</p>
											</div>
											<div style={{ marginLeft: "30px" }}>
												<Chart
													options={ViewChartOptions}
													series={ViewChartOptions.series}
													type="bar"
													width="100%"
													height={130}
												/>
											</div>
										</div>
									</Card>
								</Tooltip>
							</Grid.Cell>
							<Grid.Cell columnSpan={{ xs: 3, sm: 3, md: 3, lg: 6, xl: 6 }}>
								<Tooltip content="Displays data from the past 7 days">
									<Card padding={0}>
										<div style={{ padding: "5px 5px 0px 5px" }}>
											<div
												style={{
													padding: "10px 10px 0px 10px",
													display: "flex",
													justifyContent: "space-between",
												}}
											>
												<p
													style={{
														fontSize: "14px",
														fontWeight: "600",
													}}
												>
													Orders
												</p>
												<Icon source={CartIcon} />
											</div>
											<div
												style={{
													padding: "10px",
													display: "flex",
													justifyContent: "space-between",
												}}
											>
												<Text variant="headingSm" fontWeight="medium" as="span">
													{totalAnalytics?.total?.totalOrders || 0}
												</Text>
												<p
													style={{
														color: totalAnalytics?.total?.orderChanges >= 0 ? "green" : "red",
														display: "flex",
														alignItems: "center",
														columnGap: "5px"
													}}
												>
													{totalAnalytics?.total?.orderChanges || 0}
													<Icon source={totalAnalytics?.total?.orderChanges >= 0 ? ArrowUpIcon : ArrowDownIcon} />
												</p>
											</div>
											<div style={{ marginLeft: "30px" }}>
												<Chart
													options={OrdersChart}
													series={OrdersChart.series}
													type="bar"
													width="100%"
													height={130}
												/>
											</div>
										</div>
									</Card>
								</Tooltip>
							</Grid.Cell>
							<Grid.Cell columnSpan={{ xs: 3, sm: 3, md: 3, lg: 6, xl: 6 }}>
								<Tooltip content="Displays data from the past 7 days">
									<Card padding={0}>
										<div style={{ padding: "5px 5px 0px 5px" }}>
											<div
												style={{
													padding: "10px 10px 0px 10px",
													display: "flex",
													justifyContent: "space-between",
												}}
											>
												<p
													style={{
														fontSize: "14px",
														fontWeight: "600",
													}}
												>
													Revenue
												</p>
												<Icon source={ReceiptDollarIcon} />
											</div>
											<div
												style={{
													padding: "10px",
													display: "flex",
													justifyContent: "space-between",
												}}
											>
												<Text variant="headingSm" fontWeight="medium" as="span">
													{currency_format}
													{totalAnalytics?.total?.totalRevenue || 0}
												</Text>
												<p
													style={{
														color: totalAnalytics?.total?.revenueChanges >= 0 ? "green" : "red",
														display: "flex",
														alignItems: "center",
														columnGap: "5px"
													}}
												>
													{totalAnalytics?.total?.revenueChanges || 0}
													<Icon source={totalAnalytics?.total?.revenueChanges >= 0 ? ArrowUpIcon : ArrowDownIcon} />
												</p>
											</div>
											<div style={{ margin: "0 -9px" }}>
												<Chart
													options={RevenueChart}
													series={RevenueChart.series}
													type="area"
													height={130}
												/>
											</div>
										</div>
									</Card>
								</Tooltip>
							</Grid.Cell>
						</Grid>
					</Grid.Cell>
				</Grid>

				{/* Engagements & Reel View Charts */}
				<Grid>
					<Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 3, lg: 6, xl: 6 }}>
						<Card>
							<Text variant="headingMd" fontWeight="medium" as="p">
								Engagement Rate
							</Text>
							<Box padding={200}>
								<Chart
									options={EngagementsCharts.options}
									series={EngagementsCharts.series}
									type="donut"
									height={358}
								/>
							</Box>
						</Card>
					</Grid.Cell>
					<Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 3, lg: 6, xl: 6 }}>
						 <Box background="bg-surface" borderRadius="300" minHeight="100%">
							<div style={{ padding: "5px" }}>
								<div style={{ padding: "15px 15px 0px 10px" }}>
									<Text variant="headingMd" fontWeight="medium" as="p">
										Reel Watch Analytics
									</Text>
								</div>
								<div style={{ padding: "20px" }}>
									<Chart
										options={ReelsViewCharts.options}
										series={ReelsViewCharts.series}
										type="donut"
										height={358}
									/>
								</div>
							</div>
						</Box>
					</Grid.Cell>
				</Grid>

				{/* Orders */}
				<Card padding={0}>
					<Box padding={300}>
						<Text variant="headingMd" fontWeight="medium" as="p">
							Orders
						</Text>
					</Box>
					{(selectedPlans?.planType === "Free Plan" || loading === "fetchAnalytics" ) ?
						<SkeletonPage>
							<Layout>
								<Layout.Section>
									<SkeletonBodyText lines={10} />
								</Layout.Section>
							</Layout>
						</SkeletonPage> :
						<IndexTable
							// condensed={useBreakpoints().smDown}
							resourceName={resourceName2}
							itemCount={orderData && orderData.length}
							headings={[
								{ title: "Product" },
								{ title: "Add To Cart" },
								{ title: "Revenue" },
							]}
							selectable={false}
							emptyState={
								orderData.length === 0 && (
									<div
										style={{
											display: "flex",
											alignItems: "center",
											justifyContent: "center",
											height: "100%",
										}}
									>
										<EmptyState heading="No Orders"></EmptyState>
									</div>
								)
							}
						>
							{orderData?.map((item, index) => (
								<IndexTable.Row
									key={item.id}
									id={item.id}
									position={index}
								>
									<IndexTable.Cell>
										<InlineStack gap="200">
											<Thumbnail source={item.imageUrl} size="small" alt={item.title} />
											<BlockStack align="center">
												<Text variant="bodyMd" fontWeight="medium">
													{item.title.length > 50 ? `${item.title.slice(0, 50)}...` : item.title}
												</Text>
											</BlockStack>
										</InlineStack>
									</IndexTable.Cell>
									<IndexTable.Cell>
										<Text
											variant="bodyMd"
											fontWeight="medium"
										>
											{item.totalAddToCart}
										</Text>
									</IndexTable.Cell>
									<IndexTable.Cell>
										<Text
											variant="bodyMd"
											fontWeight="medium"
										>
											{currency_format}{item.totalRevenue}
										</Text>
									</IndexTable.Cell>
								</IndexTable.Row>
							))}
						</IndexTable>
					}
				</Card>

				{/* Most Popular Reels */}
				<Card>
					<BlockStack gap={300}>
						<Text variant="headingMd" fontWeight="medium" as="p">
							Top Performing Reels
						</Text>
						{(selectedPlans?.planType === "Free Plan" || loading === "fetchAnalytics" ) ?
							<div className="most-popular-reel-wrapper">
								{[1, 2, 3, 4, 5]?.map((video, index) =>
									<div className="most-popular-reel" key={index}>
										<Card padding={0} key={index}>
											<div style={{ width: "100%" }}>
												<div
													style={{
														height: "300px",
														width: "100%",
														backgroundColor: "#e3e3e3",
													}}
												>
												</div>
												<Box padding={200}>
													<SkeletonBodyText />
												</Box>
											</div>
										</Card>
									</div>
								)}
							</div> :	
							totalAnalytics?.topPerformingVideos?.[0]?.top5Records?.length > 0 ?
								<div className="most-popular-reel-wrapper">
									{totalAnalytics?.topPerformingVideos?.[0]?.top5Records?.map((video, index) =>
										<div className="most-popular-reel" key={index}>
											<Card padding={0} key={index}>
												<div style={{ width: "100%" }}>
													<div
														style={{
															height: "300px",
															width: "100%",
															backgroundColor: "#393838",
														}}
													>
														<video
															src={video.reelLink}
															onMouseEnter={e =>
																e.target.play()
															}
															onMouseLeave={e =>
																e.target.pause()
															}
															muted
															loop
															playsInline
															style={{
																width: "100%",
																height: "100%",
																borderRadius: "8px",
																cursor: "pointer",
																objectFit: "fill"
															}}
														>
															<source
																src={video.reelLink}
															></source>
														</video>
													</div>
													<Box padding={200}>
														<p
															style={{
																fontSize: "13px",
																fontWeight: "700",
															}}
														>
															{video.reelTitle.length > 15 ? `${video.reelTitle.slice(0, 15)}...` : video.reelTitle}
														</p>
														<p
															style={{
																fontSize: "12px",
																fontWeight: "500",
															}}
														>
															View: {video.totalViews}
														</p>
														<p
															style={{
																fontSize: "12px",
																fontWeight: "500",
															}}
														>
															Revenue: {currency_format}
															{video.totalRevenue}
														</p>
													</Box>
												</div>
											</Card>
										</div>
									)}
								</div>
								: 
								<div
									style={{
										display: "flex",
										alignItems: "center",
										justifyContent:"center",
										height: "80px",
									}}
								>
									<EmptyState heading="No Reels"></EmptyState>
								</div>
						}
					</BlockStack>
				</Card>

				{/* Bottom Analytics Data */}
				<Box paddingBlockEnd={400}>
					<Grid>
						<Grid.Cell columnSpan={{ xs: 6, sm: 3, md: 2, lg: 4, xl: 4 }}>
							<Card>
								<InlineStack gap={200}>
									<Icon source={PlayIcon} tone="base" />
									<BlockStack gap={100}>
										<Text variant="headingSm" fontWeight="medium" as="span">
											ROI Till date
										</Text>
										{loading === "fetchAnalytics" ? 
											<SkeletonBodyText lines={1} /> : 
											<Text variant="headingSm" fontWeight="medium" as="span">
												{totalAnalytics?.ROI || 0}
											</Text>
										}
									</BlockStack>
								</InlineStack>
							</Card>
						</Grid.Cell>

						<Grid.Cell columnSpan={{ xs: 6, sm: 3, md: 2, lg: 4, xl: 4 }}>
							<Card sectioned sx={{ position: "relative" }}>
								<InlineStack gap={200}>
									<Icon source={CartDownIcon} tone="base" />
									<BlockStack gap={100}>
										<Text variant="headingSm" fontWeight="medium" as="span">
											Revenue Till Date
										</Text>
										{loading === "fetchAnalytics" ? 
											<SkeletonBodyText lines={1} /> : 
											<Text variant="headingSm" fontWeight="medium" as="span">
												{currency_format}{(totalAnalytics?.revenueTillDate || 0)?.toFixed(2)}
											</Text>
										}
									</BlockStack>
								</InlineStack>
							</Card>
						</Grid.Cell>

						<Grid.Cell columnSpan={{ xs: 6, sm: 3, md: 2, lg: 4, xl: 4 }}>
							<Card sectioned sx={{ position: "relative" }}>
								<InlineStack gap={200}>
									<Icon source={CartIcon} tone="base" />
									<BlockStack gap={100}>
										<Text variant="headingSm" fontWeight="medium" as="span">
											Orders Till date
										</Text>
										{loading === "fetchAnalytics" ? 
											<SkeletonBodyText lines={1} /> : 
											<Text variant="headingSm" fontWeight="medium" as="span">
												{totalAnalytics?.ordersTillDate || 0}
											</Text>
										}
									</BlockStack>
								</InlineStack>
							</Card>
						</Grid.Cell>		
					</Grid>
				</Box>
			</BlockStack>
		</Page>
	)
}

export default Analytics
