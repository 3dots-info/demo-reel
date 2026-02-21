// React Imports
import React, { useState, useCallback, useEffect } from "react";

// Shopify Imports
import {
  Grid,
  Card,
  Text,
  Icon,
  Button,
  DatePicker,
  Popover,
  Page,
  Banner,
  BlockStack,
  Box,
  Tooltip,
  InlineStack,
  SkeletonBodyText
} from "@shopify/polaris";
import {
  PlayIcon,
  CartDownIcon,
  CartIcon,
  ReceiptDollarIcon,
  CalendarIcon,
  AlertCircleIcon,
} from "@shopify/polaris-icons";

// Icons
import analytics from "../assets/accordionSvg/analytics.svg"

// Third Party Imports
import { useNavigate } from "react-router-dom";
import Chart from "react-apexcharts";

// Custom Component
import { useToastHandler } from "../services/ApiMesaageHandling";
import { useShop } from "../services/ShopContext";
import { getCurrencySymbols } from "../services/helper";

import "../App.css";
import { usePlan } from "../services/PlanContext";

const Dashboard = () => {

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
  const backendBaseUrl = process.env.REACT_APP_API_URL;
  const shopName = useShop();
  const showToast = useToastHandler();
  const navigate = useNavigate();
  const { selectedPlans } = usePlan()

  // State
  const [popoverActive, setPopoverActive] = useState(false);
  const [analyticsData, setAnalyticsData] = useState({});
  const [currency_format, setCurrency_format] = useState("");
  const [viewOverTime, setViewOverTime] = useState("");
  const [viewOverTimeData, setViewOverTimeData] = useState([]);
  const [loading, setLoading] = useState("")

  const [{ month, year }, setDate] = useState({
    month: new Date().getMonth(),
    year: new Date().getFullYear(),
  });

  const getCurrentDate = () => new Date();
  const getSevenDaysBackDate = () => {
    const date = new Date();
    date.setDate(date.getDate() - 6);
    return date;
  }; 

  const [selectedDates, setSelectedDates] = useState({
    start: getSevenDaysBackDate(),
    end: getCurrentDate(),
  });

  const [tempSelectedDates, setTempSelectedDates] = useState(selectedDates);

  const togglePopoverActive = useCallback(
    () => setPopoverActive((active) => !active),
    []
  );

  // Fetch and Process Data
  const fetchAnalytics = async () => {
    setLoading("fetchAnalytics")
    try {
        const response = await fetch(
            `${backendBaseUrl}/analytics/analytics?shop=${shopName}`,
            {
                method: 'GET',
                headers: {
                    "Content-Type": "application/json",
                },
            }
        );

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(JSON.stringify(errorData));
        }

        const data = await response.json();
        setAnalyticsData(data.data);
        let currency_format_res = getCurrencySymbols(data.data.currency);
        setCurrency_format(currency_format_res);
    } catch (error) {
        console.error("Error fetching analytics data:", error);
        showToast(error, true);
    } finally {
      setLoading("")
    }
};


const viewOverTimeApi = async (startDate, endDate) => {
  try {
      const response = await fetch(
          `${backendBaseUrl}/analytics/video-timeList?shopName=${shopName}&startDate=${startDate}&endDate=${endDate}`,
          {
              method: 'GET',
              headers: {
                  "Content-Type": "application/json",
              },
          }
      );

      if (!response.ok) {
          const errorData = await response.json();
          throw new Error(JSON.stringify(errorData));
      }

      const data = await response.json();
      setViewOverTimeData(data?.data?.analytics);
      setViewOverTime(data?.data?.overallFormattedDuration);
  } catch (error) {
      console.error("Error fetching view over time:", error);
      showToast(error, true);
  }
};


  const formatDate = (date, format = "YYYY-MM-DD") => {
    if (!date) return "";
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const day = date.getDate().toString().padStart(2, "0");
    return format === "YYYY-MM-DD" ? `${year}-${month}-${day}` : "";
  };

  const formatDateRange = (start, end) =>
    `${formatDate(start)} - ${formatDate(end)}`;

  const handleDateChange = (dates) => {
    setTempSelectedDates(dates);
  };

  const handleConfirm = () => {
    setSelectedDates(tempSelectedDates);
    setPopoverActive(false);
  };

  const handleMonthChange = useCallback(
    (month, year) => setDate({ month, year }),
    []
  );

  // Derived Data
  const analyticsDataInArray = [
    {
      label: "Total Revenue",
      value: `${currency_format}${analyticsData.totalRevenue || 0}`,
      icon: PlayIcon,
      tooltip: "Total revenue generated through video interactions."
    },
    {
      label: "Total Orders",
      value: analyticsData.totalOrders || 0,
      icon: CartDownIcon,
      tooltip: "Total number of orders placed after watching a video."
    },
    {
      label: "Conversion Rate",
      value: analyticsData.conversionRate || 0,
      icon: CartIcon,
      tooltip: "The percentage of video viewers who completed a purchase."
    },
    {
      label: "Average Order Value",
      value: `${currency_format}${analyticsData.averageOrderValue || 0}`,
      icon: ReceiptDollarIcon,
      tooltip: "The average value of orders influenced by video interactions."
    },
  ];

  // Side Effects
  useEffect(() => {
    fetchAnalytics();
  }, []);

  useEffect(() => {
    viewOverTimeApi(
      formatDate(tempSelectedDates.start),
      formatDate(tempSelectedDates.end)
    );
  }, [selectedDates]);

  // Chart Data
  const ImpressionChart = {
    series: [
      {
        name: "Total Duration",
        data: viewOverTimeData?.map((item) => ({
          x: item.date,
          y: parseInt(item.totalDuration)
        })),
      },
    ],
    dataLabels: {
      enabled: false
    },
    chart: {
      type: "area",
      height: 160,
      toolbar: {
        show: false
      }
    },
    stroke: {
      curve: "smooth",
      width: 2,
    },
    fill: {
      opacity: 0.3,
    },
    yaxis: {
      min: 0,
      labels: {
        formatter: (val) => {
          const hours = Math.floor(val / 3600);
          const minutes = Math.floor((val % 3600) / 60);
          const seconds = val % 60;

          if (hours > 0) {
            return `${hours}hr ${minutes}m`;
          } else if (minutes > 0) {
            return `${minutes}m ${seconds}s`;
          } else {
            return `${seconds}s`;
          }
        },
      },
    },
    legend: {
      show: false,
    }
  };

  const topPerformingVideo = {
    series: [
      {
        name: "Revenue",
        data: analyticsData?.topPerformingVideos?.top5Records
          ?.map((item) => ({
            x: item?.reelTitle?.length > 12
              ? item.reelTitle.substring(0, 12) + "..."
              : item.reelTitle,
            y: item?.totalRevenue || 0,
          })) || [],
      },
    ],
    options: {
      chart: {
        toolbar: {
          show: false
        }
      },
      plotOptions: {
        bar: {
          distributed: true,
          columnWidth: '30%',
        }
      },
      dataLabels: {
        enabled: false,
      },
      fill: {
        colors: ['rgba(146, 254, 194, 1)']
      },
      xaxis: {
        labels: {
          show: true,
          style: {
            fontSize: '9px',
            fontWeight: '500',
          }
        }
      },
      yaxis: {
        min: 0,
        labels: {
          formatter: (val) => {
            if (!val || isNaN(val)) return `${currency_format} 0`;

            let formattedValue = val >= 1000 ? (val / 1000).toFixed(1) + "K" : val;
            return `${currency_format} ${formattedValue}`;
          }
        },
      },
      legend: {
        show: false,
      }
    }
  };

  // Convert Currency 
  const currencyCode = analyticsData?.currency || "INR";
  const formattedPrice = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currencyCode,
    minimumFractionDigits: 2,
  }).format(analyticsData?.topPerformingVideos?.totalRevenueSum || 0);

  return (
      <Page title="Store Performance Overview">
        <BlockStack gap={200}>
          {(selectedPlans?.reminderViews || selectedPlans?.limitReached) && (
            <>
              {selectedPlans?.planType === "Free Plan" && (
                <Banner title="Limit Reached" tone="warning">
                  {selectedPlans?.limitReached ? (
                    <>
                     <Text variant="headingSm" as="h6">
                        Looks like you’ve reached your monthly view limit, so
                        your widgets are temporarily paused. Don’t worry — you
                        can easily:
                      </Text>
                      <p>
                        • Upgrade your plan to get more monthly views, or
                        <br />• Wait until next month when your limit resets
                        automatically.
                      </p>
                    </>
                  ) : (
                    <>
                      <Text variant="headingSm" as="h6">
                        Your videos are driving amazing engagement!
                      </Text>
                      <p>
                        You're almost at your {selectedPlans?.viewLimit} monthly views!
                      </p>
                      <p>
                        Upgrade to Basic Plan and enjoy more views, dedicated support.
                      </p>
                    </>
                  )}
                </Banner>
              )}

              {selectedPlans?.planType === "Basic Plan" && (
                <Banner title="Limit Reached" tone="warning">
                  {selectedPlans?.limitReached ? (
                    <>
                      <Text variant="headingSm" as="h6">
                        Looks like you’ve reached your monthly view limit, so
                        your widgets are temporarily paused. Don’t worry — you
                        can easily:
                      </Text>
                      <p>
                        • Upgrade your plan to get more monthly views, or
                        <br />• Wait until next month when your limit resets
                        automatically.
                      </p>
                    </>
                  ) : (
                    <>
                      <Text variant="headingSm" as="h6">
                        Your videos are driving amazing engagement!
                      </Text>
                      <p>
                        You're almost at your {selectedPlans?.viewLimit} monthly views!
                      </p>
                      <p>
                        Upgrade to Growth Plan and enjoy more views, dedicated support, and VIP growth features.
                      </p>
                    </>
                  )}
                </Banner>
              )}

              {selectedPlans?.planType === "Growth Plan" && (
                <Banner title="Limit Reached" tone="warning">
                  {selectedPlans?.limitReached ? (
                    <>
                      <Text variant="headingSm" as="h6">
                        Looks like you’ve reached your monthly view limit, so
                        your widgets are temporarily paused. Don’t worry — you
                        can easily:
                      </Text>
                      <p>
                        • Upgrade your plan to get more monthly views, or
                        <br />• Wait until next month when your limit resets
                        automatically.
                      </p>
                    </>
                  ) : (
                    <>
                      <Text variant="headingSm" as="h6">
                        Your videos are driving amazing engagement!
                      </Text>
                      <p>
                        You're almost at your {selectedPlans?.viewLimit} monthly views!
                      </p>
                      <p>
                        Upgrade to Advance Plan and enjoy more views, dedicated support, and VIP growth features.
                      </p>
                    </>
                  )}
                </Banner>
              )}
            </>
          )}

          <Grid>
            {analyticsDataInArray.map((data, index) => (
              <Grid.Cell
                key={index}
                columnSpan={{ xs: 6, sm: 6, md: 3, lg: 3, xl: 3 }}
              >
                <Tooltip content={data?.tooltip} dismissOnMouseOut preferredPosition="above">
                  <Card padding={0}>
                    <Box padding={400}>
                      <div
                        className="dashboard-analytics-wrapper"
                        style={{ display: "flex", columnGap: "12px" }}
                      >
                        <Icon source={data?.icon} tone="base" />
                        <BlockStack gap={100}>
                          <Text variant="headingSm" fontWeight="semibold" as="span">{data?.label}</Text>
                          <Text variant="headingSm" fontWeight="medium" as="span">
                            {loading === "fetchAnalytics" ? <SkeletonBodyText lines={1} /> : data?.value}
                          </Text>
                        </BlockStack>
                      </div>
                    </Box>
                  </Card>
                </Tooltip>
              </Grid.Cell>
            ))}
          </Grid>

          <Grid>
            <Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 6, lg: 6, xl: 6 }}>
              <Box background="bg-surface" borderRadius="300" padding={400} minHeight="100%">
                <InlineStack align="space-between">
                  <BlockStack gap={200}>
                    <InlineStack gap={200}>
                      <Text variant="headingMd" fontWeight="medium" as="p">Views Over Time</Text>
                      <Tooltip content="Track total watch time based on customer engagement with your shoppable videos." dismissOnMouseOut preferredPosition="above">
                        <Icon source={AlertCircleIcon} tone="base" />
                      </Tooltip>
                    </InlineStack>
                    <Text variant="headingLg" fontWeight="medium" as="p">
                      {viewOverTime || "0 min"}
                    </Text>
                  </BlockStack>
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
                          <Icon source={CalendarIcon} tone="base" />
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
                        onChange={handleDateChange}
                        onMonthChange={handleMonthChange}
                        selected={tempSelectedDates}
                        allowRange
                        disableDatesAfter={new Date()} // disables future dates
                      />
                      <div
                        style={{
                          marginTop: "16px",
                          display: "flex",
                          justifyContent: "flex-end",
                        }}
                      >
                        <Button onClick={handleConfirm}>Confirm</Button>
                      </div>
                    </div>
                  </Popover>
                </InlineStack>
                <div style={{ height: "230px" }}>
                  <Chart
                    options={ImpressionChart}
                    series={ImpressionChart.series}
                    type="area"
                    height="100%"
                  />
                </div>
              </Box>
            </Grid.Cell>
            <Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 6, lg: 6, xl: 6 }}>
              <Box background="bg-surface" borderRadius="300" padding={400} minHeight="100%">
                {/* <div style={{ width: "100%" }}> */}
                  <BlockStack gap={200}>
                    <InlineStack gap={200}>
                      <Text variant="headingMd" fontWeight="medium" as="p">
                        Top Performing Videos
                      </Text>
                      <Tooltip content="This shows your top-performing videos ranked by total revenue generated." dismissOnMouseOut preferredPosition="above">
                        <Icon source={AlertCircleIcon} tone="base" />
                      </Tooltip>
                    </InlineStack>
                    <Text variant="headingLg" fontWeight="medium" as="p">
                      {formattedPrice}
                    </Text>
                  </BlockStack>
                  <div style={{ height: "237px" }}>
                    <Chart
                      options={topPerformingVideo.options}
                      series={topPerformingVideo.series}
                      type="bar"
                      height="100%"
                    />
                  </div>
                {/* </div> */}
              </Box>
            </Grid.Cell>
          </Grid>

          <Card>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <Text variant="headingMd" fontWeight="medium" as="p">
                  Unlock Full Analytics
                </Text>
                <div style={{ margin: "7px 0px 10px 0px" }}>
                  <Text as="p">
                  Track engagement, revenue, and customer interactions with advanced video analytics.
                  </Text>
                </div>
                <Button variant="primary" onClick={() => navigate("/analytics")}>
                View Full Analytics
                </Button>
              </div>
              <div style={{
                width: "115px", height: "90px"
              }}>
                <img
                  alt=""
                  width="100%"
                  height="100%"
                  style={{
                    objectFit: "cover",
                    objectPosition: "center",
                  }}
                  src={analytics}
                />
              </div>
            </div>
          </Card>
        </BlockStack>
      </Page >
  );
};

export default Dashboard;

          {/* <Card>
            <Text variant="headingMd" as="h6">
              {" "}
              How to Add Video Reels in Video library?{" "}
            </Text>
            <div style={{ margin: "12px 0" }}>
              <Text as="p">
                Activate app embed in order to start using the app.
              </Text>
            </div>
            <Button onClick={() => console.log("hhh")}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  columnGap: "4px",
                }}
              >
                <Icon source={PlayIcon} tone="base" /> Watch Video
              </div>
            </Button>
          </Card> */}

        {/* <Card>
          <Text variant="headingMd" as="h6">
            {" "}
            How to Edit Video Reels in Custom Design?{" "}
          </Text>
          <div style={{ margin: "12px 0" }}>
            <Text as="p">
              Activate app embed in order to start using the app.
            </Text>
          </div>
          <Button onClick={() => console.log("hhh")}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                columnGap: "4px",
              }}
            >
              <Icon source={PlayIcon} tone="base" /> Watch Video
            </div>
          </Button>
        </Card> */}