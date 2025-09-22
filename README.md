# kiroku-dl-rule34

A professional Node.js application for downloading images and videos from rule34.xxx with database integration and configurable search management.

## Languages / Мови / 言語

- [English](#english) (Current)
- [Українська](#українська) README_UA.md
- [日本語](#日本語) README_JP(日本語版).md

---

## English

### Features

- 🔍 **Flexible Search Configuration** - Configure multiple searches through `config.json`
- 🗄️ **Database Integration** - SQLite database to track downloaded files and prevent duplicates
- ⚡ **Smart Duplicate Detection** - Skip already downloaded files automatically
- 🏷️ **Global Tag Blacklist** - Filter out unwanted content globally
- 🔄 **Automatic URL Conversion** - Converts Rule34.xxx URLs to API endpoints automatically
- ⏱️ **Configurable Delays** - Respect rate limits with customizable delays
- 📊 **Download Statistics** - Track your download statistics
- 🛡️ **Error Handling** - Robust error handling with optional skip-on-error functionality

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn package manager

### Installation

1. **Clone the repository**
   ```bash
   git clone <your-repository-url>
   cd rule34-downloader
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Create environment file**
   
   Create a `.env` file in the root directory:
   ```env
   RULE34_API_KEY=your_api_key_here
   USER_ID=your_user_id_here
   ```
   
   > **Note:** You can obtain your API key and User ID from your Rule34.xxx profile settings.

4. **Configure your searches**
   
   Edit `config.json` to add your desired searches (see [Configuration](#configuration) section).

5. **Run the application**
   ```bash
   npm start
   ```

### Configuration

The application is configured through `config.json`. Here's a breakdown of the configuration options:

#### Basic Structure

```json
{
  "app": {
    "download_dir": "downloads"
  },
  "api": {
    "baseUrl": "https://api.rule34.xxx/index.php?page=dapi&s=post&q=index",
    "basePostLimit": 100
  },
  "download": {
    "useDatabase": true,
    "skipDownloaded": true,
    "skipErrors": true,
    "delayTime": 2000
  },
  "tags": {
    "blacklist": ["-ai_generated", "-gore", "-vore", "-guro", "-underage"]
  },
  "searches": [
    {
      "name": "example_search",
      "url": "https://rule34.xxx/index.php?page=post&s=list&tags=your_tags_here",
      "skipDownloaded": false
    }
  ]
}
```

#### Configuration Options

##### App Settings
- `download_dir`: Directory where files will be downloaded (default: "downloads")

##### API Settings
- `baseUrl`: Rule34 API base URL (usually doesn't need to be changed)
- `basePostLimit`: Number of posts to fetch per API request (max: 1000)

##### Download Settings
- `useDatabase`: Enable SQLite database for tracking downloads (recommended: true)
- `skipDownloaded`: Skip files that are already downloaded (recommended: true)
- `skipErrors`: Continue downloading even if some files fail (recommended: true)
- `delayTime`: Delay between downloads in milliseconds (recommended: 2000)

##### Tags
- `blacklist`: Array of tags to exclude from all searches (prefix with `-`)

##### Searches
Each search object requires:
- `name`: Unique identifier for the search (used for folder naming)
- `url`: Direct Rule34.xxx URL (will be automatically converted to API format)
- `skipDownloaded`: Override global skipDownloaded setting for this search

### Usage Examples

#### Adding a New Search

1. Go to Rule34.xxx and perform your desired search
2. Copy the URL from your browser
3. Add it to the `searches` array in `config.json`:

```json
{
  "name": "my_favorite_artist",
  "url": "https://rule34.xxx/index.php?page=post&s=list&tags=artist_name",
  "skipDownloaded": true
}
```

#### Global Tag Filtering

Add unwanted tags to the global blacklist to filter them from all searches:

```json
"tags": {
  "blacklist": ["-ai_generated", "-gore", "-violence", "-your_unwanted_tag"]
}
```

### File Organization

```
project-root/
├── downloads/           # Downloaded files organized by search name
│   ├── search1/
│   ├── search2/
│   └── ...
├── src                  # Source code
├── pot.sqlite           # SQLite database (if enabled)
├── config.json          # Main configuration file
├── .env                 # Environment variables (API keys)
├── .env.sample          # Environment variables sample (Delete .sample to use)
├── index.js             # Entry point
└── ...
```

### Database Schema

When `useDatabase` is enabled, the application tracks:
- Post ID and hash
- File URL and local path
- Search name and tags
- File size and extension
- Download timestamp

### Troubleshooting

#### Common Issues

1. **API Rate Limiting**
   - Increase `delayTime` in config.json
   - Ensure you're using valid API credentials

2. **Download Failures**
   - Check your internet connection
   - Verify the Rule34.xxx URLs are accessible
   - Enable `skipErrors` to continue with other downloads

3. **Database Errors**
   - Delete `database.sqlite` to reset the database
   - Set `useDatabase` to `false` if issues persist

#### Getting Help

For issues, feature requests, or questions:
- 🐛 **Bug Reports**: [Create an issue](../../issues/new?template=bug_report.md)
- 💡 **Feature Requests**: [Create an issue](../../issues/new?template=feature_request.md)
- ❓ **Questions**: [Create an issue](../../issues/new?template=question.md)

### Environment Variables

Create a `.env` file with the following variables:

```env
# Optional: Your Rule34.xxx API key (improves rate limits)
RULE34_API_KEY=your_api_key_here

# Optional: Your Rule34.xxx User ID
USER_ID=your_user_id_here
```

> **How to get API credentials:**
> 1. Log in to Rule34.xxx
> 2. Go to your profile settings
> 3. Find the API section
> 4. Copy your API key and User ID

### Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

### License

This project is licensed under the GNU General Public License v3.0. See the [LICENSE](LICENSE) file for details.

This project is provided as-is for educational purposes. Please respect Rule34.xxx's terms of service and rate limits.

---

**Disclaimer:** This tool is for educational purposes only. Users are responsible for complying with all applicable laws and the website's terms of service.