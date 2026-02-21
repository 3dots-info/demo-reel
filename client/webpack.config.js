const path = require("path")
const dotenv = require("dotenv")
const webpack = require("webpack")
const WebpackObfuscator = require("webpack-obfuscator")
const HtmlWebpackPlugin = require("html-webpack-plugin")
const MiniCssExtractPlugin = require("mini-css-extract-plugin")
const TerserPlugin = require("terser-webpack-plugin")
const { CleanWebpackPlugin } = require("clean-webpack-plugin")

const currentEnv = process.env.NODE_ENV || "development"
const envFile =
	currentEnv === "production" ? ".env.production" : ".env.development"

// Load environment variables from the appropriate file
const env = dotenv.config({ path: envFile }).parsed || {}

// // Load different .env files based on the environment (development/production)
// const envFilePath =
// 	process.env.NODE_ENV === "production"
// 		? ".env.production"
// 		: ".env.development"
// const env = dotenv.config({ path: envFilePath }).parsed || {}


module.exports = {
	devtool: false,
	mode: process.env.NODE_ENV || "production",
	entry: "./src/index.js",
	output: {
		path: path.resolve(__dirname, "../server/build"),
		filename: "bundle.js",
		publicPath: "/",
	},
	optimization: {
		minimize: true,
		runtimeChunk: false,
		minimizer: [
			new TerserPlugin({
				terserOptions: {
					format: {
						comments: false,
					},
				},
				extractComments: false,
			}),
		],
	},
	module: {
		rules: [
			{
				test: /\.(js|jsx)$/,
				exclude: /node_modules/,
				use: {
					loader: "babel-loader",
					options: {
						presets: ["@babel/preset-env", "@babel/preset-react"],
					},
				},
			},
			{
				test: /\.css$/,
				use: [MiniCssExtractPlugin.loader, "css-loader"],
			},
			{
				test: /\.(png|jpe?g|gif|svg)$/,
				type: "asset/resource",
			},
			{
				test: /\.mp4$/,

				use: ["file-loader"],
			},
		],
	},
	resolve: {
		extensions: [".js", ".jsx"],
	},
	plugins: [
		new MiniCssExtractPlugin({
			filename: "bundle.css",
		}),
		new HtmlWebpackPlugin({
			template: "./public/index.html",
			filename: "index.html",
			title: "CT Back In Stock",
		}),
		new CleanWebpackPlugin({
			cleanOnceBeforeBuildPatterns: ["**/*"],
			cleanStaleWebpackAssets: true,
		}),
		new webpack.DefinePlugin({
			"process.env": JSON.stringify(env),
		}),
		new WebpackObfuscator(
			{
				rotateStringArray: true,
			},
			[]
		),
	],
	devServer: {
		static: {
			directory: path.join(__dirname, "build"),
		},
		hot: false,
		historyApiFallback: true,
		open: true,
		port: 3000,
		devMiddleware: {
			writeToDisk: true,
		},
		proxy: [
			{
				context: ["/api"],
				target: process.env.REACT_APP_API_URL,
				changeOrigin: true,
				secure: false,
			},
		],
	},
}
